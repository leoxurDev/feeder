import {
  AI_SYSTEM_INSTRUCTION,
  DEFAULT_GEMINI_MODEL,
  GEMINI_API_BASE,
  MAX_CONTEXT_MESSAGES,
} from '@/constants/ai';
import { getLanguageNameForAI, type AppLanguage } from '@/i18n/translations';
import type { BabyProfile, ChatMessage, DiaperLog, FeedLog, VolumeUnit } from '@/types/models';
import { computeTodaySummary } from '@/utils/analytics';
import {
  formatElapsedSince,
  formatVolume,
  getBabyAgeBreakdown,
  getStageForAgeMonths,
} from '@/utils/baby-age';

export type GeminiErrorCode =
  | 'missing_key'
  | 'invalid_key'
  | 'rate_limited'
  | 'model_not_found'
  | 'safety_blocked'
  | 'truncated'
  | 'network'
  | 'timeout'
  | 'aborted'
  | 'empty_response'
  | 'unknown';

export class GeminiApiError extends Error {
  code: GeminiErrorCode;
  status?: number;

  constructor(code: GeminiErrorCode, message: string, status?: number) {
    super(message);
    this.name = 'GeminiApiError';
    this.code = code;
    this.status = status;
  }
}

const VALID_MODEL_ID_RE = /^[a-zA-Z0-9._-]+$/;

export function normalizeGeminiModelId(raw?: string): string {
  return (raw || DEFAULT_GEMINI_MODEL).trim().replace(/^models\//i, '');
}

function assertValidModelId(modelId: string): void {
  if (!VALID_MODEL_ID_RE.test(modelId)) {
    throw new GeminiApiError(
      'model_not_found',
      `Model ID "${modelId}" contains invalid characters. Pick a valid model in Baby Settings.`
    );
  }
}

/**
 * Builds an anonymized, privacy-safe summary of baby state.
 * Intentionally omits baby name, parent name, DOB, gender, birth weight, or contact info.
 */
export function buildAnonymizedBabyContext(
  profile: BabyProfile | null,
  feedLogs: FeedLog[],
  diaperLogs: DiaperLog[],
  language: AppLanguage = 'en',
  volumeUnit: VolumeUnit = 'ml'
): string {
  const langName = getLanguageNameForAI(language);
  if (!profile) {
    return [
      `Response Language: ${langName} (CRITICAL: reply strictly in this language!)`,
      'Baby profile not set yet. Give general evidence-based Indian baby feeding guidance and ask baby age when helpful.',
    ].join('\n');
  }

  const age = getBabyAgeBreakdown(profile.dob);
  const stage = getStageForAgeMonths(age.months);
  const summary = computeTodaySummary(feedLogs, diaperLogs, profile);

  const dietLabel =
    profile.dietPreference === 'veg'
      ? 'Vegetarian'
      : profile.dietPreference === 'eggetarian'
        ? 'Eggetarian (vegetarian + egg)'
        : 'Combined Vegetarian + Non-Vegetarian (veg + egg + chicken/fish/meat)';

  const regionLabel =
    profile.regionPreference === 'south_india'
      ? 'South Indian'
      : profile.regionPreference === 'north_india'
        ? 'North Indian'
        : 'Combined South & North Indian';

  const lastFeedText = summary.lastFeed
    ? `${formatElapsedSince(summary.lastFeed.startedAt)} (${summary.lastFeed.type})`
    : 'none logged yet';

  return [
    `Response Language: ${langName} (CRITICAL: reply strictly in this language!)`,
    'Anonymous Baby Context (no personal identifiers):',
    `- Age: ${age.label} (${age.months} months, ${age.totalDays} days total)`,
    `- Nutrition stage: ${stage.label} — ${stage.title}`,
    `- Primary milk mode: ${profile.primaryFeedMode}`,
    `- Regional food style: ${regionLabel}`,
    `- Family diet preference: ${dietLabel}`,
    `- Feeds logged today: ${summary.feedCount}`,
    `- Total milk volume logged today: ${formatVolume(summary.volumeMl, volumeUnit)}`,
    `- Total nursing time today: ${Math.round(summary.nursingSeconds / 60)} min`,
    `- Wet diapers logged today: ${summary.wetDiapers}, Dirty diapers today: ${summary.dirtyDiapers}`,
    `- Last feed: ${lastFeedText}`,
  ].join('\n');
}

interface GeminiPart {
  text?: string;
  thought?: boolean;
}

interface GeminiResponsePayload {
  candidates?: {
    finishReason?: string;
    content?: {
      parts?: GeminiPart[];
    };
  }[];
  promptFeedback?: {
    blockReason?: string;
  };
  error?: {
    message?: string;
    code?: number;
    status?: string;
  };
}

function normalizeConversationHistory(
  history: ChatMessage[],
  nextUserText: string
): { role: 'user' | 'model'; parts: { text: string }[] }[] {
  const filtered = history
    .filter((m) => !m.isError && !m.isRedFlagWarning && m.text.trim().length > 0)
    .slice(-MAX_CONTEXT_MESSAGES);

  const turns: { role: 'user' | 'model'; parts: { text: string }[] }[] = [];
  for (const m of filtered) {
    const role: 'user' | 'model' = m.role === 'assistant' ? 'model' : 'user';
    const prev = turns[turns.length - 1];
    if (prev && prev.role === role) {
      prev.parts[0].text = `${prev.parts[0].text}\n\n${m.text}`;
    } else {
      turns.push({ role, parts: [{ text: m.text }] });
    }
  }

  // Gemini expects conversation contents to begin with a user turn.
  while (turns.length > 0 && turns[0].role === 'model') {
    turns.shift();
  }

  const last = turns[turns.length - 1];
  if (last && last.role === 'user') {
    if (last.parts[0].text.trim() !== nextUserText.trim()) {
      last.parts[0].text = `${last.parts[0].text}\n\n${nextUserText}`;
    }
  } else {
    turns.push({ role: 'user', parts: [{ text: nextUserText }] });
  }

  return turns;
}

export async function sendGeminiChatMessage(params: {
  apiKey: string;
  modelId?: string;
  history: ChatMessage[];
  userText: string;
  profile: BabyProfile | null;
  feedLogs: FeedLog[];
  diaperLogs: DiaperLog[];
  language?: AppLanguage;
  volumeUnit?: VolumeUnit;
  signal?: AbortSignal;
}): Promise<string> {
  const apiKey = params.apiKey.trim();
  if (!apiKey) {
    throw new GeminiApiError(
      'missing_key',
      'Add your free Google AI Studio Gemini API key in Baby Settings to start chatting.'
    );
  }

  const modelId = normalizeGeminiModelId(params.modelId);
  assertValidModelId(modelId);
  const url = `${GEMINI_API_BASE}/${encodeURIComponent(modelId)}:generateContent`;

  const babyContext = buildAnonymizedBabyContext(
    params.profile,
    params.feedLogs,
    params.diaperLogs,
    params.language ?? 'en',
    params.volumeUnit ?? 'ml'
  );

  const contents = normalizeConversationHistory(params.history, params.userText);

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 25000);

  const onExternalAbort = () => controller.abort();
  if (params.signal) {
    if (params.signal.aborted) {
      clearTimeout(timeoutId);
      throw new GeminiApiError('aborted', 'Request cancelled.');
    }
    params.signal.addEventListener('abort', onExternalAbort);
  }

  try {
    const postGenerate = (includeThinkingConfig: boolean) =>
      fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: `${AI_SYSTEM_INSTRUCTION}\n\n${babyContext}` }],
          },
          contents,
          generationConfig: {
            temperature: 0.55,
            maxOutputTokens: 1200,
            ...(includeThinkingConfig ? { thinkingConfig: { thinkingBudget: 256 } } : {}),
          },
        }),
        signal: controller.signal,
      });

    let response = await postGenerate(true);

    let data: GeminiResponsePayload | null = null;
    try {
      data = (await response.json()) as GeminiResponsePayload;
    } catch {
      data = null;
    }

    // Retry cleanly once without thinkingConfig if the selected model rejects that field.
    if (
      response.status === 400 &&
      /thinking|unknown name/i.test(data?.error?.message ?? '')
    ) {
      response = await postGenerate(false);
      try {
        data = (await response.json()) as GeminiResponsePayload;
      } catch {
        data = null;
      }
    }

    if (!response.ok) {
      const apiMsg = data?.error?.message ?? '';
      const apiStatus = data?.error?.status ?? '';
      if (response.status === 429) {
        throw new GeminiApiError(
          'rate_limited',
          'Free-tier rate limit reached. Wait about a minute and try again.',
          429
        );
      }
      if (
        response.status === 401 ||
        response.status === 403 ||
        apiStatus === 'API_KEY_INVALID' ||
        /api[ _]?key/i.test(apiMsg)
      ) {
        throw new GeminiApiError(
          'invalid_key',
          'That Gemini API key looks invalid or blocked. Check your key in Baby Settings.',
          response.status
        );
      }
      if (response.status === 404 || /model.*not found/i.test(apiMsg)) {
        throw new GeminiApiError(
          'model_not_found',
          `Model "${modelId}" is unavailable on this key. Pick another model in Baby Settings.`,
          response.status
        );
      }
      if (response.status === 400) {
        throw new GeminiApiError(
          'unknown',
          apiMsg || 'Invalid request format or model parameter. Check Baby Settings.',
          400
        );
      }
      if (response.status >= 500) {
        throw new GeminiApiError(
          'network',
          'Gemini servers are temporarily busy. Please try again in a moment.',
          response.status
        );
      }
      throw new GeminiApiError(
        'unknown',
        apiMsg || `Gemini returned an error (${response.status}). Please try again.`,
        response.status
      );
    }

    if (data?.promptFeedback?.blockReason) {
      throw new GeminiApiError(
        'safety_blocked',
        'That prompt could not be answered due to safety filters. Try rephrasing gently or consult your pediatrician.'
      );
    }

    const candidate = data?.candidates?.[0];
    const finishReason = candidate?.finishReason;
    if (finishReason === 'SAFETY' || finishReason === 'RECITATION') {
      throw new GeminiApiError(
        'safety_blocked',
        'This reply was held back by safety filters. Please rephrase or ask your pediatrician directly.'
      );
    }

    const text =
      candidate?.content?.parts
        ?.filter((p) => !p.thought)
        .map((p) => p.text ?? '')
        .join('')
        .trim() ?? '';

    if (!text) {
      throw new GeminiApiError(
        'empty_response',
        finishReason === 'MAX_TOKENS'
          ? 'Reply used up the token limit before finishing. Try a shorter question.'
          : 'Gemini returned an empty answer. Try rephrasing your question.'
      );
    }

    if (finishReason === 'MAX_TOKENS') {
      return `${text}\n\n*(Reply trimmed — ask a quick follow-up for more details.)*`;
    }

    return text;
  } catch (err) {
    if (err instanceof GeminiApiError) throw err;
    if ((err as { name?: string } | null)?.name === 'AbortError') {
      if (timedOut) {
        throw new GeminiApiError(
          'timeout',
          'The request timed out. Check your internet connection and try again.'
        );
      }
      throw new GeminiApiError('aborted', 'Request cancelled.');
    }
    throw new GeminiApiError(
      'network',
      'Could not reach Gemini. Make sure you are online — or browse offline guides in the Log tab.'
    );
  } finally {
    clearTimeout(timeoutId);
    params.signal?.removeEventListener('abort', onExternalAbort);
  }
}

export async function testGeminiConnection(
  apiKey: string,
  modelId: string,
  signal?: AbortSignal
): Promise<string> {
  const cleanKey = apiKey.trim();
  const cleanModel = normalizeGeminiModelId(modelId);
  assertValidModelId(cleanModel);
  const url = `${GEMINI_API_BASE}/${encodeURIComponent(cleanModel)}:generateContent`;
  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 15000);
  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      throw new GeminiApiError('aborted', 'Connection test cancelled.');
    }
    signal.addEventListener('abort', onExternalAbort);
  }
  try {
    const postPing = (includeThinkingConfig: boolean) =>
      fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': cleanKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: 'Reply with OK' }] }],
          generationConfig: {
            maxOutputTokens: 64,
            ...(includeThinkingConfig ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
          },
        }),
        signal: controller.signal,
      });

    let response = await postPing(true);
    let data = (await response.json().catch(() => null)) as GeminiResponsePayload | null;
    if (
      response.status === 400 &&
      /thinking|unknown name/i.test(data?.error?.message ?? '')
    ) {
      response = await postPing(false);
      data = (await response.json().catch(() => null)) as GeminiResponsePayload | null;
    }

    if (!response.ok) {
      const apiMsg = data?.error?.message || `Connection failed (${response.status}).`;
      const code: GeminiErrorCode =
        response.status === 401 || response.status === 403
          ? 'invalid_key'
          : response.status === 404
            ? 'model_not_found'
            : response.status === 429
              ? 'rate_limited'
              : response.status === 400
                ? 'unknown'
                : response.status >= 500
                  ? 'network'
                  : 'unknown';
      throw new GeminiApiError(code, apiMsg, response.status);
    }
    return `Connected to ${cleanModel}!`;
  } catch (err) {
    if (err instanceof GeminiApiError) throw err;
    if ((err as { name?: string } | null)?.name === 'AbortError') {
      throw new GeminiApiError(
        timedOut ? 'timeout' : 'aborted',
        timedOut ? 'Connection test timed out.' : 'Connection test cancelled.'
      );
    }
    throw new GeminiApiError('network', 'Could not reach Gemini. Check your internet connection.');
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}
