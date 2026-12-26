import type {
  AppDataBackup,
  AppSettings,
  BabyMood,
  BabyProfile,
  BreastSide,
  ChatMessage,
  DailyChecklist,
  DiaperLog,
  DiaperType,
  FeedLog,
  FeedType,
  GrowthEntry,
  MealLog,
  MealSlot,
  SpitUpLevel,
  TriedFoodRecord,
  UtensilType,
  VaccineReaction,
  VaccineRecord,
  WidgetId,
  WidgetPreference,
  WidgetSize,
} from '@/types/models';

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024; // 5 MB cap

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const FEED_TYPES = new Set<FeedType>(['breast', 'formula', 'expressed']);
const BREAST_SIDES = new Set<BreastSide>(['left', 'right']);
const UTENSIL_TYPES = new Set<UtensilType>(['breast', 'bottle', 'paladai', 'katori_spoon']);
const SPIT_UP_LEVELS = new Set<SpitUpLevel>(['none', 'mild', 'heavy']);
const MOODS = new Set<BabyMood>(['calm', 'sleepy', 'fussy']);
const DIAPER_TYPES = new Set<DiaperType>(['wet', 'dirty', 'both']);
const MEAL_SLOTS = new Set<MealSlot>(['morning', 'mid_morning', 'lunch', 'evening', 'dinner']);
const VACCINE_REACTIONS = new Set<VaccineReaction>([
  'none',
  'mild_fever',
  'sore_spot',
  'fussy',
  'consult_doctor',
]);
const LANGUAGES = new Set(['en', 'ta', 'te', 'kn', 'ml', 'hi', 'bn', 'mr']);
const GENDERS = new Set(['girl', 'boy', 'neutral']);
const FEED_MODES = new Set(['breast', 'formula', 'expressed', 'mixed']);
const DIET_PREFS = new Set(['veg', 'eggetarian', 'non_veg']);
const REGION_PREFS = new Set(['south_india', 'north_india', 'both']);
const WIDGET_IDS = new Set<WidgetId>([
  'next_feed',
  'nursing_timer',
  'milk_balance',
  'diapers',
  'vaccines',
  'mom_care',
  'meals',
  'growth',
]);
const WIDGET_SIZES = new Set<WidgetSize>(['small', 'medium', 'large']);
const YMD_RE = /^\d{4}-\d{2}-\d{2}$/;
const FORMULA_PREFIX_RE = /^[ \t]*[=+\-@\t\r]/;

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Recursively copies JSON data while stripping prototype-pollution keys
 * (__proto__, constructor, prototype) using own-property enumeration only.
 */
export function stripDangerousKeys<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item)) as unknown as T;
  }
  if (!isPlainObject(value)) {
    return value;
  }
  const clean: Record<string, unknown> = Object.create(null);
  for (const key of Object.keys(value)) {
    if (DANGEROUS_KEYS.has(key)) continue;
    clean[key] = stripDangerousKeys(value[key]);
  }
  return { ...clean } as T;
}

function isValidIsoTimestamp(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0) return false;
  return Number.isFinite(Date.parse(value));
}

function isValidYmdString(value: unknown): value is string {
  if (typeof value !== 'string' || !YMD_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function sanitizeFeedLogs(raw: unknown): FeedLog[] {
  if (!Array.isArray(raw)) {
    throw new Error('This file does not look like a Nourish backup (missing feed logs).');
  }
  const out: FeedLog[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    if (typeof item.id !== 'string' || !item.id.trim()) continue;
    if (!FEED_TYPES.has(item.type as FeedType)) continue;
    if (!isValidIsoTimestamp(item.startedAt)) continue;
    const endedAt = isValidIsoTimestamp(item.endedAt) ? item.endedAt : item.startedAt;
    const leftSeconds = isFiniteNonNegative(item.leftSeconds) ? item.leftSeconds : 0;
    const rightSeconds = isFiniteNonNegative(item.rightSeconds) ? item.rightSeconds : 0;
    const utensil = UTENSIL_TYPES.has(item.utensil as UtensilType)
      ? (item.utensil as UtensilType)
      : item.type === 'breast'
        ? 'breast'
        : 'bottle';
    out.push({
      id: item.id,
      type: item.type as FeedType,
      startedAt: item.startedAt,
      endedAt,
      leftSeconds,
      rightSeconds,
      lastSide: BREAST_SIDES.has(item.lastSide as BreastSide)
        ? (item.lastSide as BreastSide)
        : undefined,
      volumeMl:
        typeof item.volumeMl === 'number' && Number.isFinite(item.volumeMl) && item.volumeMl >= 0
          ? item.volumeMl
          : undefined,
      utensil,
      formulaNote: typeof item.formulaNote === 'string' ? item.formulaNote : undefined,
      burped: Boolean(item.burped),
      spitUp: SPIT_UP_LEVELS.has(item.spitUp as SpitUpLevel)
        ? (item.spitUp as SpitUpLevel)
        : 'none',
      mood: MOODS.has(item.mood as BabyMood) ? (item.mood as BabyMood) : 'calm',
      note: typeof item.note === 'string' ? item.note : undefined,
    });
  }
  return out;
}

function sanitizeDiaperLogs(raw: unknown): DiaperLog[] {
  if (!Array.isArray(raw)) {
    throw new Error('This file does not look like a Nourish backup (missing diaper logs).');
  }
  const out: DiaperLog[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    if (typeof item.id !== 'string' || !item.id.trim()) continue;
    if (!DIAPER_TYPES.has(item.type as DiaperType)) continue;
    if (!isValidIsoTimestamp(item.loggedAt)) continue;
    out.push({
      id: item.id,
      type: item.type as DiaperType,
      loggedAt: item.loggedAt,
      note: typeof item.note === 'string' ? item.note : undefined,
    });
  }
  return out;
}

function sanitizeGrowthLogs(raw: unknown): GrowthEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: GrowthEntry[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    if (typeof item.id !== 'string' || !item.id.trim()) continue;
    if (!isValidYmdString(item.date)) continue;
    if (typeof item.weightKg !== 'number' || !Number.isFinite(item.weightKg) || item.weightKg <= 0) {
      continue;
    }
    out.push({
      id: item.id,
      date: item.date,
      weightKg: item.weightKg,
      lengthCm:
        typeof item.lengthCm === 'number' && Number.isFinite(item.lengthCm) && item.lengthCm > 0
          ? item.lengthCm
          : undefined,
      headCm:
        typeof item.headCm === 'number' && Number.isFinite(item.headCm) && item.headCm > 0
          ? item.headCm
          : undefined,
      note: typeof item.note === 'string' ? item.note : undefined,
    });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

function sanitizeMealLogs(raw: unknown): MealLog[] {
  if (!Array.isArray(raw)) return [];
  const out: MealLog[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    if (typeof item.id !== 'string' || !item.id.trim()) continue;
    if (typeof item.foodId !== 'string' || !item.foodId.trim()) continue;
    if (!MEAL_SLOTS.has(item.slot as MealSlot)) continue;
    if (!isValidIsoTimestamp(item.loggedAt) || !isValidYmdString(item.dateKey)) continue;
    out.push({
      id: item.id,
      foodId: item.foodId,
      slot: item.slot as MealSlot,
      loggedAt: item.loggedAt,
      dateKey: item.dateKey,
    });
  }
  return out;
}

function sanitizeVaccineRecords(raw: unknown): Record<string, VaccineRecord> {
  if (!isPlainObject(raw)) return {};
  const out: Record<string, VaccineRecord> = {};
  for (const key of Object.keys(raw)) {
    if (DANGEROUS_KEYS.has(key)) continue;
    const val = raw[key];
    if (!isPlainObject(val)) continue;
    const vaccineId = typeof val.vaccineId === 'string' && val.vaccineId.trim() ? val.vaccineId : key;
    if (!isValidYmdString(val.givenDate)) continue;
    const reaction =
      typeof val.reaction === 'string' && VACCINE_REACTIONS.has(val.reaction as VaccineReaction)
        ? (val.reaction as VaccineReaction)
        : undefined;
    out[key] = {
      vaccineId,
      givenDate: val.givenDate,
      clinicNote: typeof val.clinicNote === 'string' ? val.clinicNote : undefined,
      reaction,
      batchNote: typeof val.batchNote === 'string' ? val.batchNote : undefined,
    };
  }
  return out;
}

function sanitizeProfile(raw: unknown): BabyProfile | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.name !== 'string' || !raw.name.trim()) return null;
  if (!isValidYmdString(raw.dob)) return null;
  if (raw.dob > safeDateKey(new Date())) return null;
  const cleaned = stripDangerousKeys(raw);
  const weight =
    typeof cleaned.birthWeightKg === 'number' &&
    Number.isFinite(cleaned.birthWeightKg) &&
    cleaned.birthWeightKg >= 0.5 &&
    cleaned.birthWeightKg <= 10
      ? cleaned.birthWeightKg
      : 3.0;
  const gender =
    typeof cleaned.gender === 'string' && GENDERS.has(cleaned.gender)
      ? cleaned.gender
      : 'neutral';
  const primaryFeedMode =
    typeof cleaned.primaryFeedMode === 'string' && FEED_MODES.has(cleaned.primaryFeedMode)
      ? cleaned.primaryFeedMode
      : 'mixed';
  const dietPreference =
    typeof cleaned.dietPreference === 'string' && DIET_PREFS.has(cleaned.dietPreference)
      ? cleaned.dietPreference
      : 'non_veg';
  const regionPreference =
    typeof cleaned.regionPreference === 'string' && REGION_PREFS.has(cleaned.regionPreference)
      ? cleaned.regionPreference
      : 'both';
  const targetFeedIntervalMins =
    typeof cleaned.targetFeedIntervalMins === 'number' &&
    Number.isFinite(cleaned.targetFeedIntervalMins) &&
    cleaned.targetFeedIntervalMins >= 60 &&
    cleaned.targetFeedIntervalMins <= 480
      ? Math.round(cleaned.targetFeedIntervalMins)
      : undefined;
  return {
    ...(cleaned as unknown as BabyProfile),
    name: raw.name.trim(),
    dob: raw.dob,
    birthWeightKg: weight,
    gender: gender as BabyProfile['gender'],
    primaryFeedMode: primaryFeedMode as BabyProfile['primaryFeedMode'],
    dietPreference: dietPreference as BabyProfile['dietPreference'],
    regionPreference: regionPreference as BabyProfile['regionPreference'],
    targetFeedIntervalMins,
  };
}

function sanitizeRecordMap<T>(raw: unknown): Record<string, T> {
  if (!isPlainObject(raw)) return {};
  const out: Record<string, T> = {};
  for (const key of Object.keys(raw)) {
    if (DANGEROUS_KEYS.has(key)) continue;
    if (isPlainObject(raw[key])) {
      out[key] = stripDangerousKeys(raw[key]) as T;
    }
  }
  return out;
}

function sanitizeChatMessages(raw: unknown): ChatMessage[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (m): m is Record<string, unknown> =>
        isPlainObject(m) &&
        typeof m.id === 'string' &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.text === 'string' &&
        isValidIsoTimestamp(m.createdAt)
    )
    .map((m) => stripDangerousKeys(m) as unknown as ChatMessage);
}

export function sanitizeWidgetPrefs(
  raw: unknown,
  fallback?: WidgetPreference[]
): WidgetPreference[] | undefined {
  if (!Array.isArray(raw)) return fallback;
  const seen = new Set<WidgetId>();
  const out: WidgetPreference[] = [];
  for (const item of raw) {
    if (!isPlainObject(item)) continue;
    if (typeof item.id !== 'string' || !WIDGET_IDS.has(item.id as WidgetId)) continue;
    if (typeof item.enabled !== 'boolean') continue;
    if (typeof item.size !== 'string' || !WIDGET_SIZES.has(item.size as WidgetSize)) continue;
    const id = item.id as WidgetId;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ id, enabled: item.enabled, size: item.size as WidgetSize });
  }
  return out.length > 0 ? out : fallback;
}

function sanitizeSettings(raw: unknown, defaultSettings: AppSettings): AppSettings {
  if (!isPlainObject(raw)) return { ...defaultSettings };
  const cleaned = stripDangerousKeys(raw);
  const allowedKeys = Object.keys(defaultSettings) as (keyof AppSettings)[];
  const merged: Record<string, unknown> = { ...defaultSettings };
  for (const key of allowedKeys) {
    if (key in cleaned && cleaned[key] !== undefined) {
      merged[key] = cleaned[key];
    }
  }
  if (typeof merged.themeMode !== 'string' || !['system', 'day', 'night'].includes(merged.themeMode)) {
    merged.themeMode = defaultSettings.themeMode;
  }
  if (merged.volumeUnit !== 'ml' && merged.volumeUnit !== 'oz') {
    merged.volumeUnit = defaultSettings.volumeUnit;
  }
  if (typeof merged.language !== 'string' || !LANGUAGES.has(merged.language)) {
    merged.language = defaultSettings.language;
  }
  const boolKeys: (keyof AppSettings)[] = [
    'feedRemindersEnabled',
    'vitD3ReminderEnabled',
    'isDemoDataLoaded',
    'hasCompletedTour',
    'diaperTrackingEnabled',
    'vaccineTrackingEnabled',
    'vaccineRemindersEnabled',
  ];
  for (const bk of boolKeys) {
    if (merged[bk] !== undefined && typeof merged[bk] !== 'boolean') {
      merged[bk] = defaultSettings[bk];
    }
  }
  if (
    typeof merged.vitD3ReminderHour !== 'number' ||
    !Number.isInteger(merged.vitD3ReminderHour) ||
    merged.vitD3ReminderHour < 0 ||
    merged.vitD3ReminderHour > 23
  ) {
    merged.vitD3ReminderHour = defaultSettings.vitD3ReminderHour;
  }
  if (
    typeof merged.vitD3ReminderMinute !== 'number' ||
    !Number.isInteger(merged.vitD3ReminderMinute) ||
    merged.vitD3ReminderMinute < 0 ||
    merged.vitD3ReminderMinute > 59
  ) {
    merged.vitD3ReminderMinute = defaultSettings.vitD3ReminderMinute;
  }
  if (typeof merged.geminiModelId !== 'string' || !/^[a-zA-Z0-9._-]+$/.test(merged.geminiModelId)) {
    merged.geminiModelId = defaultSettings.geminiModelId;
  }
  merged.widgetPrefs = sanitizeWidgetPrefs(cleaned.widgetPrefs, defaultSettings.widgetPrefs);
  return merged as unknown as AppSettings;
}

export function validateBackupJsonWithDefaults(
  rawText: string,
  defaultSettings: AppSettings,
  schemaVersion = 1
): AppDataBackup {
  if (typeof rawText !== 'string' || rawText.length === 0) {
    throw new Error('Backup file is empty.');
  }
  if (rawText.length > MAX_BACKUP_BYTES) {
    throw new Error('Backup file is too large (max 5 MB).');
  }
  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(rawText);
  } catch {
    throw new Error('Invalid backup file format (could not parse JSON).');
  }
  if (!isPlainObject(parsedRaw)) {
    throw new Error('Invalid backup file format.');
  }
  const parsed = stripDangerousKeys(parsedRaw);
  const feedLogs = sanitizeFeedLogs(parsed.feedLogs);
  const diaperLogs = sanitizeDiaperLogs(parsed.diaperLogs);

  return {
    schemaVersion:
      typeof parsed.schemaVersion === 'number' && Number.isFinite(parsed.schemaVersion)
        ? parsed.schemaVersion
        : schemaVersion,
    exportedAt: isValidIsoTimestamp(parsed.exportedAt)
      ? parsed.exportedAt
      : new Date().toISOString(),
    appName: 'Nourish',
    profile: sanitizeProfile(parsed.profile),
    feedLogs,
    diaperLogs,
    growthLogs: sanitizeGrowthLogs(parsed.growthLogs),
    mealLogs: sanitizeMealLogs(parsed.mealLogs),
    triedFoods: sanitizeRecordMap<TriedFoodRecord>(parsed.triedFoods),
    checklists: sanitizeRecordMap<DailyChecklist>(parsed.checklists),
    chatMessages: sanitizeChatMessages(parsed.chatMessages),
    settings: sanitizeSettings(parsed.settings, defaultSettings),
    bookmarkedGuideIds: Array.isArray(parsed.bookmarkedGuideIds)
      ? parsed.bookmarkedGuideIds.filter((id): id is string => typeof id === 'string')
      : [],
    vaccineRecords: sanitizeVaccineRecords(parsed.vaccineRecords),
  };
}

/**
 * Escapes a CSV cell and neutralizes spreadsheet formula injection (CWE-1236)
 * for values beginning with =, +, -, @, tab, or carriage return.
 */
export function escapeCsvCell(value: string | number | boolean | undefined): string {
  let str = String(value ?? '');
  if (FORMULA_PREFIX_RE.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function safeDateKey(date: Date): string {
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function buildFeedsCsvPure(feedLogs: FeedLog[]): string {
  const header = [
    'Date',
    'Start Time',
    'Type',
    'Utensil',
    'Left (min)',
    'Right (min)',
    'Last Side',
    'Volume (ml)',
    'Burped',
    'Spit Up',
    'Mood',
    'Note',
  ].join(',');

  const sorted = [...feedLogs].sort((a, b) => {
    const tA = Date.parse(a.startedAt);
    const tB = Date.parse(b.startedAt);
    return (Number.isFinite(tB) ? tB : 0) - (Number.isFinite(tA) ? tA : 0);
  });

  const rows = sorted.map((log) => {
    const start = new Date(log.startedAt);
    const validDate = !Number.isNaN(start.getTime());
    return [
      safeDateKey(start),
      validDate ? start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
      log.type,
      log.utensil,
      (log.leftSeconds / 60).toFixed(1),
      (log.rightSeconds / 60).toFixed(1),
      log.lastSide ?? '',
      log.volumeMl ?? '',
      log.burped ? 'Yes' : 'No',
      log.spitUp,
      log.mood,
      log.note ?? '',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [header, ...rows].join('\n');
}
