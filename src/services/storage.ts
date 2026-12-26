import { ensureLocalStorage } from '@/services/install-local-storage';

ensureLocalStorage();

import { DEFAULT_GEMINI_MODEL } from '@/constants/ai';
import { isPlainObject, stripDangerousKeys } from '@/utils/backup-validation';
import type {
  ActiveBreastTimer,
  AppSettings,
  BabyProfile,
  ChatMessage,
  DailyChecklist,
  DiaperLog,
  FeedLog,
  GrowthEntry,
  MealLog,
  TriedFoodRecord,
  VaccineRecord,
  WidgetPreference,
} from '@/types/models';

export const DEFAULT_WIDGET_PREFS: WidgetPreference[] = [
  { id: 'vaccines', enabled: true, size: 'medium' },
  { id: 'next_feed', enabled: true, size: 'small' },
  { id: 'diapers', enabled: true, size: 'small' },
  { id: 'milk_balance', enabled: true, size: 'medium' },
  { id: 'nursing_timer', enabled: false, size: 'small' },
  { id: 'mom_care', enabled: true, size: 'small' },
  { id: 'meals', enabled: true, size: 'medium' },
  { id: 'growth', enabled: true, size: 'large' },
];

export const CURRENT_SCHEMA_VERSION = 1;

export const STORAGE_KEYS = {
  schemaVersion: '@poshan/v1/schemaVersion',
  profile: '@poshan/v1/profile',
  feedLogs: '@poshan/v1/feedLogs',
  diaperLogs: '@poshan/v1/diaperLogs',
  growthLogs: '@poshan/v1/growthLogs',
  mealLogs: '@poshan/v1/mealLogs',
  triedFoods: '@poshan/v1/triedFoods',
  checklists: '@poshan/v1/checklists',
  chatMessages: '@poshan/v1/chatMessages',
  settings: '@poshan/v1/settings',
  activeTimer: '@poshan/v1/activeTimer',
  bookmarkedGuides: '@poshan/v1/bookmarkedGuides',
  vaccineRecords: '@poshan/v1/vaccineRecords',
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'system',
  volumeUnit: 'ml',
  language: 'en',
  feedRemindersEnabled: false,
  vitD3ReminderEnabled: false,
  vitD3ReminderHour: 9,
  vitD3ReminderMinute: 0,
  geminiModelId: DEFAULT_GEMINI_MODEL,
  isDemoDataLoaded: false,
  hasCompletedTour: false,
  diaperTrackingEnabled: true,
  vaccineTrackingEnabled: true,
  vaccineRemindersEnabled: false,
  widgetPrefs: DEFAULT_WIDGET_PREFS,
};

function getSafeStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function readJson<T>(key: string, fallback: T): T {
  const store = getSafeStorage();
  if (!store) return fallback;
  try {
    const raw = store.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(fallback)) {
      return (Array.isArray(parsed) ? stripDangerousKeys(parsed) : fallback) as T;
    }
    if (isPlainObject(fallback)) {
      return (isPlainObject(parsed) ? stripDangerousKeys(parsed) : fallback) as T;
    }
    if (fallback === null) {
      return (parsed === null || isPlainObject(parsed) ? stripDangerousKeys(parsed) : fallback) as T;
    }
    if (typeof parsed !== typeof fallback) {
      return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function writeJson<T>(key: string, value: T): boolean {
  const store = getSafeStorage();
  if (!store) return false;
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(key: string): void {
  const store = getSafeStorage();
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    // Ignore storage removal errors
  }
}

export interface PersistedStateSnapshot {
  profile: BabyProfile | null;
  feedLogs: FeedLog[];
  diaperLogs: DiaperLog[];
  growthLogs: GrowthEntry[];
  mealLogs: MealLog[];
  triedFoods: Record<string, TriedFoodRecord>;
  checklists: Record<string, DailyChecklist>;
  chatMessages: ChatMessage[];
  settings: AppSettings;
  activeTimer: ActiveBreastTimer | null;
  bookmarkedGuideIds: string[];
  vaccineRecords: Record<string, VaccineRecord>;
}

export function loadPersistedState(): PersistedStateSnapshot {
  // Run future schema migrations here when CURRENT_SCHEMA_VERSION increases.
  const storedVersion = readJson<number>(STORAGE_KEYS.schemaVersion, 0);
  if (storedVersion < CURRENT_SCHEMA_VERSION) {
    writeJson(STORAGE_KEYS.schemaVersion, CURRENT_SCHEMA_VERSION);
  }

  const savedSettings = readJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
  const safeWidgetPrefs = Array.isArray(savedSettings.widgetPrefs)
    ? savedSettings.widgetPrefs.filter(
        (p) =>
          p &&
          typeof p === 'object' &&
          typeof p.id === 'string' &&
          typeof p.enabled === 'boolean' &&
          typeof p.size === 'string'
      )
    : undefined;
  const safeHour =
    typeof savedSettings.vitD3ReminderHour === 'number' &&
    Number.isInteger(savedSettings.vitD3ReminderHour) &&
    savedSettings.vitD3ReminderHour >= 0 &&
    savedSettings.vitD3ReminderHour <= 23
      ? savedSettings.vitD3ReminderHour
      : DEFAULT_SETTINGS.vitD3ReminderHour;
  const safeMinute =
    typeof savedSettings.vitD3ReminderMinute === 'number' &&
    Number.isInteger(savedSettings.vitD3ReminderMinute) &&
    savedSettings.vitD3ReminderMinute >= 0 &&
    savedSettings.vitD3ReminderMinute <= 59
      ? savedSettings.vitD3ReminderMinute
      : DEFAULT_SETTINGS.vitD3ReminderMinute;

  return {
    profile: readJson<BabyProfile | null>(STORAGE_KEYS.profile, null),
    feedLogs: readJson<FeedLog[]>(STORAGE_KEYS.feedLogs, []),
    diaperLogs: readJson<DiaperLog[]>(STORAGE_KEYS.diaperLogs, []),
    growthLogs: readJson<GrowthEntry[]>(STORAGE_KEYS.growthLogs, []),
    mealLogs: readJson<MealLog[]>(STORAGE_KEYS.mealLogs, []),
    triedFoods: readJson<Record<string, TriedFoodRecord>>(STORAGE_KEYS.triedFoods, {}),
    checklists: readJson<Record<string, DailyChecklist>>(STORAGE_KEYS.checklists, {}),
    chatMessages: readJson<ChatMessage[]>(STORAGE_KEYS.chatMessages, []),
    settings: {
      ...DEFAULT_SETTINGS,
      ...savedSettings,
      vitD3ReminderHour: safeHour,
      vitD3ReminderMinute: safeMinute,
      widgetPrefs:
        safeWidgetPrefs && safeWidgetPrefs.length > 0
          ? safeWidgetPrefs
          : DEFAULT_SETTINGS.widgetPrefs,
    },
    activeTimer: readJson<ActiveBreastTimer | null>(STORAGE_KEYS.activeTimer, null),
    bookmarkedGuideIds: readJson<string[]>(STORAGE_KEYS.bookmarkedGuides, []),
    vaccineRecords: readJson<Record<string, VaccineRecord>>(STORAGE_KEYS.vaccineRecords, {}),
  };
}

export function clearAllAppData(): void {
  Object.values(STORAGE_KEYS).forEach((key) => {
    if (key !== STORAGE_KEYS.schemaVersion) {
      removeKey(key);
    }
  });
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
