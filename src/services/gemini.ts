import {
  AI_SYSTEM_INSTRUCTION,
  DEFAULT_GEMINI_MODEL,
  GEMINI_API_BASE,
  MAX_CONTEXT_MESSAGES,
} from '@/constants/ai';
import { getLanguageNameForAI, type AppLanguage } from '@/i18n/translations';
import type { BabyProfile, ChatMessage, DiaperLog, FeedLog } from '@/types/models';
import { computeTodaySummary } from '@/utils/analytics';
import { formatElapsedSince, getBabyAgeBreakdown, getStageForAgeMonths } from '@/utils/baby-age';

export type GeminiErrorCode =
  | 'missing_key'
  | 'invalid_key'
  | 'rate_limited'
  | 'model_not_found'
  | 'network'
  | 'timeout'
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

/**
 * Builds an anonymized, privacy-safe summary of baby state.
 * Intentionally omits baby name, parent name, location, or any personal identifier.
 */
export function buildAnonymizedBabyContext(
  profile: BabyProfile | null,
  feedLogs: FeedLog[],
  diaperLogs: DiaperLog[],
  language: AppLanguage = 'en'
): string {
  const langName = getLanguageNameForAI(language);
  if (!profile) {
    return [
      `Response Language: ${langName}`,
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
    `Anonymous Baby Context (no personal identifiers):`,
    `- Age: ${age.label} (${age.months} months, ${age.totalDays} days total)`,
    `- Nutrition stage: ${stage.label} — ${stage.title}`,
    `- Primary milk mode: ${profile.primaryFeedMode}`,
    `- Regional food style: ${regionLabel}`,
    `- Family diet preference: ${dietLabel}`,
    `- Feeds logged today: ${summary.feedCount}`,
    `- Total milk volume logged today: ${summary.volumeMl} ml`,
    `- Total nursing time today: ${Math.round(summary.nursingSeconds / 60)} min`,
    `- Wet diapers logged today: ${summary.wetDiapers}, Dirty diapers today: ${summary.dirtyDiapers}`,
    `- Last feed: ${lastFeedText}`,
  ].join('\n');
}

interface GeminiResponsePayload {
  candidates?: {
    content?: {
      parts?: { text?: string }[];
    };
  }[];
  error?: {
    message?: string;
    code?: number;
    status?: string;
  };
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
}): Promise<string> {
  const apiKey = params.apiKey.trim();
  if (!apiKey) {
    throw new GeminiApiError(
      'missing_key',
      'Add your free Google AI Studio Gemini API key in Baby > Settings to start chatting.'
    );
  }

  const modelId = (params.modelId || DEFAULT_GEMINI_MODEL).trim();
  const url = `${GEMINI_API_BASE}/${encodeURIComponent(modelId)}:generateContent`;

  const babyContext = buildAnonymizedBabyContext(
    params.profile,
    params.feedLogs,
    params.diaperLogs,
    params.language ?? 'en'
  );

  const recentHistory = params.history
    .filter((m) => !m.isError)
    .slice(-MAX_CONTEXT_MESSAGES)
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text }],
    }));

  const contents = [
    ...recentHistory,
    {
      role: 'user',
      parts: [{ text: params.userText }],
    },
  ];

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch(url, {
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
          maxOutputTokens: 700,
        },
      }),
      signal: controller.signal,
    });

    let data: GeminiResponsePayload | null = null;
    try {
      data = (await response.json()) as GeminiResponsePayload;
    } catch {
      data = null;
    }

    if (!response.ok) {
      const apiMsg = data?.error?.message ?? '';
      if (response.status === 429) {
        throw new GeminiApiError(
          'rate_limited',
          'Gemini free-tier rate limit reached. Please wait a minute and try again.',
          429
        );
      }
      if (response.status === 401 || response.status === 403 || /api key/i.test(apiMsg)) {
        throw new GeminiApiError(
          'invalid_key',
          'That Gemini API key looks invalid or blocked. Check your key in Baby > Settings.',
          response.status
        );
      }
      if (response.status === 404) {
        throw new GeminiApiError(
          'model_not_found',
          `Model "${modelId}" is not available on this key. Pick another free-tier model in Baby > Settings.`,
          404
        );
      }
      throw new GeminiApiError(
        'unknown',
        apiMsg || `Gemini returned an error (${response.status}). Please try again.`,
        response.status
      );
    }

    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? '')
        .join('')
        .trim() ?? '';

    if (!text) {
      throw new GeminiApiError(
        'empty_response',
        'Gemini returned an empty answer. Try rephrasing your question.'
      );
    }

    return text;
  } catch (err) {
    if (err instanceof GeminiApiError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new GeminiApiError(
        'timeout',
        'The request timed out. Check your internet connection and try again.'
      );
    }
    throw new GeminiApiError(
      'network',
      'Could not reach Gemini. Make sure you are online — or browse the offline Indian Feeding Guide in the Log tab.'
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function testGeminiConnection(
  apiKey: string,
  modelId: string
): Promise<string> {
  const reply = await sendGeminiChatMessage({
    apiKey,
    modelId,
    history: [],
    userText: 'Reply with only the words: Connected successfully.',
    profile: null,
    feedLogs: [],
    diaperLogs: [],
  });
  return reply;
}
