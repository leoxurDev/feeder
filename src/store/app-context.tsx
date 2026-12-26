import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, useColorScheme as useSystemColorScheme } from 'react-native';

import { getNextPriorityVaccines } from '@/data/indian-vaccines';
import { TRANSLATIONS, type TranslationStrings } from '@/i18n/translations';
import {
  cancelFeedReminders,
  cancelVaccineDueReminder,
  cancelVitD3Reminder,
  dismissOngoingNursingNotification,
  scheduleDailyVitD3Reminder,
  scheduleNextFeedReminder,
  scheduleVaccineDueReminder,
  showOngoingNursingNotification,
} from '@/services/notifications';
import {
  clearAllAppData,
  DEFAULT_SETTINGS,
  generateId,
  loadPersistedState,
  STORAGE_KEYS,
  writeJson,
} from '@/services/storage';
import type {
  ActiveBreastTimer,
  AppDataBackup,
  AppSettings,
  BabyProfile,
  BreastSide,
  ChatMessage,
  DailyChecklist,
  DiaperLog,
  FeedLog,
  GrowthEntry,
  MealLog,
  TriedFoodRecord,
  VaccineRecord,
} from '@/types/models';
import { getBabyAgeBreakdown, getDefaultFeedIntervalMins, toLocalDateKey } from '@/utils/baby-age';
import { buildDemoData } from '@/utils/demo-data';
import { buildAllWidgetSnapshots } from '@/widgets/build-snapshots';
import { reloadNativeWidgets, syncNativeWidgets } from '@/widgets/nourish-widgets';

interface AppContextValue {
  hydrated: boolean;
  effectiveScheme: 'light' | 'dark';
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
  queuedChatPrompt: string | null;
  queueChatPrompt: (prompt: string) => void;
  clearQueuedChatPrompt: () => void;
  saveProfile: (input: Omit<BabyProfile, 'id' | 'createdAt' | 'updatedAt'>) => BabyProfile;
  addFeedLog: (input: Omit<FeedLog, 'id'>) => FeedLog;
  restoreFeedLog: (entry: FeedLog) => void;
  updateFeedLog: (id: string, patch: Partial<Omit<FeedLog, 'id'>>) => void;
  deleteFeedLog: (id: string) => void;
  addDiaperLog: (type: DiaperLog['type'], note?: string, loggedAt?: string) => DiaperLog;
  restoreDiaperLog: (entry: DiaperLog) => void;
  updateDiaperLog: (id: string, patch: Partial<Omit<DiaperLog, 'id'>>) => void;
  deleteDiaperLog: (id: string) => void;
  addGrowthEntry: (input: Omit<GrowthEntry, 'id'>) => GrowthEntry;
  updateGrowthEntry: (id: string, patch: Partial<Omit<GrowthEntry, 'id'>>) => void;
  deleteGrowthEntry: (id: string) => void;
  logMeal: (foodId: string, slot: MealLog['slot']) => MealLog;
  restoreMealLog: (entry: MealLog) => void;
  removeMealLog: (id: string) => void;
  updateTriedFood: (record: TriedFoodRecord) => void;
  toggleDailyChecklist: (
    dateKey: string,
    field: 'vitD3Given' | 'ironDropsGiven' | 'momMealTaken' | 'momStretched' | 'momRested'
  ) => void;
  adjustMomWater: (dateKey: string, delta: number) => void;
  toggleGuideBookmark: (topicId: string) => void;
  logVaccine: (record: VaccineRecord) => void;
  logVaccinesBatch: (records: VaccineRecord[]) => void;
  removeVaccineRecord: (vaccineId: string) => void;
  appendChatMessages: (messages: ChatMessage[]) => void;
  clearChatMessages: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  startOrResumeTimer: (side: BreastSide) => void;
  pauseTimer: () => void;
  switchTimerSide: (nextSide: BreastSide) => void;
  updateActiveTimerDraft: (
    patch: Partial<Pick<ActiveBreastTimer, 'draftBurped' | 'draftSpitUp' | 'draftMood' | 'draftNote'>>
  ) => void;
  discardTimer: () => void;
  finishTimerAndSave: (extra?: Partial<Pick<FeedLog, 'burped' | 'spitUp' | 'mood' | 'note'>>) => FeedLog | null;
  loadDemoData: () => void;
  clearDemoData: () => void;
  importBackupData: (backup: AppDataBackup) => void;
  resetAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function compareIsoDesc(a: string, b: string): number {
  const tA = Date.parse(a);
  const tB = Date.parse(b);
  return (Number.isFinite(tB) ? tB : 0) - (Number.isFinite(tA) ? tA : 0);
}

export function AppProvider({ children }: PropsWithChildren) {
  const systemScheme = useSystemColorScheme();
  const [hydrated, setHydrated] = useState(false);

  const [profile, setProfile] = useState<BabyProfile | null>(null);
  const [feedLogs, setFeedLogs] = useState<FeedLog[]>([]);
  const [diaperLogs, setDiaperLogs] = useState<DiaperLog[]>([]);
  const [growthLogs, setGrowthLogs] = useState<GrowthEntry[]>([]);
  const [mealLogs, setMealLogs] = useState<MealLog[]>([]);
  const [triedFoods, setTriedFoods] = useState<Record<string, TriedFoodRecord>>({});
  const [checklists, setChecklists] = useState<Record<string, DailyChecklist>>({});
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [activeTimer, setActiveTimer] = useState<ActiveBreastTimer | null>(null);
  const [bookmarkedGuideIds, setBookmarkedGuideIds] = useState<string[]>([]);
  const [vaccineRecords, setVaccineRecords] = useState<Record<string, VaccineRecord>>({});
  const [queuedChatPrompt, setQueuedChatPrompt] = useState<string | null>(null);

  // Refs mirror latest state so mutations keep React state updaters 100% pure
  // and back-to-back calls (e.g. onboarding saveProfile + logVaccinesBatch) never collide.
  const profileRef = useRef<BabyProfile | null>(profile);
  const feedLogsRef = useRef<FeedLog[]>(feedLogs);
  const diaperLogsRef = useRef<DiaperLog[]>(diaperLogs);
  const growthLogsRef = useRef<GrowthEntry[]>(growthLogs);
  const mealLogsRef = useRef<MealLog[]>(mealLogs);
  const triedFoodsRef = useRef<Record<string, TriedFoodRecord>>(triedFoods);
  const checklistsRef = useRef<Record<string, DailyChecklist>>(checklists);
  const chatMessagesRef = useRef<ChatMessage[]>(chatMessages);
  const settingsRef = useRef<AppSettings>(settings);
  const activeTimerRef = useRef<ActiveBreastTimer | null>(activeTimer);
  const bookmarkedGuideIdsRef = useRef<string[]>(bookmarkedGuideIds);
  const vaccineRecordsRef = useRef<Record<string, VaccineRecord>>(vaccineRecords);
  const finishingTimerRef = useRef(false);

  profileRef.current = profile;
  feedLogsRef.current = feedLogs;
  diaperLogsRef.current = diaperLogs;
  growthLogsRef.current = growthLogs;
  mealLogsRef.current = mealLogs;
  triedFoodsRef.current = triedFoods;
  checklistsRef.current = checklists;
  chatMessagesRef.current = chatMessages;
  settingsRef.current = settings;
  activeTimerRef.current = activeTimer;
  bookmarkedGuideIdsRef.current = bookmarkedGuideIds;
  vaccineRecordsRef.current = vaccineRecords;

  const queueChatPrompt = useCallback((prompt: string) => {
    setQueuedChatPrompt(prompt);
  }, []);

  const clearQueuedChatPrompt = useCallback(() => {
    setQueuedChatPrompt(null);
  }, []);

  useEffect(() => {
    const snap = loadPersistedState();
    profileRef.current = snap.profile;
    feedLogsRef.current = snap.feedLogs;
    diaperLogsRef.current = snap.diaperLogs;
    growthLogsRef.current = snap.growthLogs;
    mealLogsRef.current = snap.mealLogs;
    triedFoodsRef.current = snap.triedFoods;
    checklistsRef.current = snap.checklists;
    chatMessagesRef.current = snap.chatMessages;
    settingsRef.current = snap.settings;
    activeTimerRef.current = snap.activeTimer;
    bookmarkedGuideIdsRef.current = snap.bookmarkedGuideIds;
    vaccineRecordsRef.current = snap.vaccineRecords;

    setProfile(snap.profile);
    setFeedLogs(snap.feedLogs);
    setDiaperLogs(snap.diaperLogs);
    setGrowthLogs(snap.growthLogs);
    setMealLogs(snap.mealLogs);
    setTriedFoods(snap.triedFoods);
    setChecklists(snap.checklists);
    setChatMessages(snap.chatMessages);
    setSettings(snap.settings);
    setActiveTimer(snap.activeTimer);
    setBookmarkedGuideIds(snap.bookmarkedGuideIds);
    setVaccineRecords(snap.vaccineRecords);
    setHydrated(true);
  }, []);

  // Sync native widgets and pause polling when app is backgrounded (QA-26).
  useEffect(() => {
    if (!hydrated || !profile) return;
    const push = () => {
      syncNativeWidgets(
        buildAllWidgetSnapshots({
          profile,
          feedLogs,
          diaperLogs,
          checklists,
          activeTimer,
          vaccineRecords,
          settings,
        })
      );
    };
    let intervalId: ReturnType<typeof setInterval> | null = null;
    const startPolling = () => {
      if (intervalId) return;
      intervalId = setInterval(push, 60_000);
    };
    const stopPolling = () => {
      if (!intervalId) return;
      clearInterval(intervalId);
      intervalId = null;
    };

    push();
    if (AppState.currentState === 'active') {
      startPolling();
    }
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        push();
        reloadNativeWidgets();
        startPolling();
      } else {
        stopPolling();
      }
    });
    return () => {
      stopPolling();
      sub.remove();
    };
  }, [hydrated, profile, feedLogs, diaperLogs, checklists, activeTimer, vaccineRecords, settings]);

  // Keep vaccine due-date notification synced cleanly after profile or vaccine state commits (QA-7).
  useEffect(() => {
    if (!hydrated) return;
    if (
      !profile ||
      !settings.vaccineRemindersEnabled ||
      settings.vaccineTrackingEnabled === false
    ) {
      void cancelVaccineDueReminder();
      return;
    }
    const next = getNextPriorityVaccines(profile.dob, vaccineRecords);
    const first = next.nextMilestoneItems[0];
    if (first && next.nextMilestoneDateKey) {
      void scheduleVaccineDueReminder(
        `${first.item.stageLabel}: ${first.item.shortName}`,
        next.nextMilestoneDateKey,
        profile.name || 'baby'
      );
    } else {
      void cancelVaccineDueReminder();
    }
  }, [
    hydrated,
    profile,
    vaccineRecords,
    settings.vaccineRemindersEnabled,
    settings.vaccineTrackingEnabled,
  ]);

  const effectiveScheme: 'light' | 'dark' = !hydrated
    ? 'light'
    : settings.themeMode === 'night'
      ? 'dark'
      : settings.themeMode === 'day'
        ? 'light'
        : systemScheme === 'dark'
          ? 'dark'
          : 'light';

  const saveProfile = useCallback(
    (input: Omit<BabyProfile, 'id' | 'createdAt' | 'updatedAt'>): BabyProfile => {
      const nowIso = new Date().toISOString();
      const current = profileRef.current;
      const next: BabyProfile = {
        ...input,
        id: current?.id ?? generateId('baby'),
        createdAt: current?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };
      profileRef.current = next;
      setProfile(next);
      writeJson(STORAGE_KEYS.profile, next);
      return next;
    },
    []
  );

  const scheduleReminderIfEnabled = useCallback(
    (targetProfile: BabyProfile | null, targetSettings: AppSettings) => {
      if (!targetSettings.feedRemindersEnabled || !targetProfile) return;
      const age = getBabyAgeBreakdown(targetProfile.dob);
      const mins =
        targetProfile.targetFeedIntervalMins && targetProfile.targetFeedIntervalMins > 0
          ? targetProfile.targetFeedIntervalMins
          : getDefaultFeedIntervalMins(age.months, age.totalDays);
      void scheduleNextFeedReminder(mins, targetProfile.name || 'baby');
    },
    []
  );

  const addFeedLog = useCallback(
    (input: Omit<FeedLog, 'id'>): FeedLog => {
      const entry: FeedLog = { ...input, id: generateId('feed') };
      const next = [entry, ...feedLogsRef.current];
      feedLogsRef.current = next;
      setFeedLogs(next);
      writeJson(STORAGE_KEYS.feedLogs, next);
      scheduleReminderIfEnabled(profileRef.current, settingsRef.current);
      return entry;
    },
    [scheduleReminderIfEnabled]
  );

  const restoreFeedLog = useCallback((entry: FeedLog) => {
    const prev = feedLogsRef.current;
    if (prev.some((f) => f.id === entry.id)) return;
    const next = [entry, ...prev].sort((a, b) => compareIsoDesc(a.startedAt, b.startedAt));
    feedLogsRef.current = next;
    setFeedLogs(next);
    writeJson(STORAGE_KEYS.feedLogs, next);
  }, []);

  const updateFeedLog = useCallback((id: string, patch: Partial<Omit<FeedLog, 'id'>>) => {
    const next = feedLogsRef.current.map((item) => (item.id === id ? { ...item, ...patch } : item));
    feedLogsRef.current = next;
    setFeedLogs(next);
    writeJson(STORAGE_KEYS.feedLogs, next);
  }, []);

  const deleteFeedLog = useCallback((id: string) => {
    const next = feedLogsRef.current.filter((item) => item.id !== id);
    feedLogsRef.current = next;
    setFeedLogs(next);
    writeJson(STORAGE_KEYS.feedLogs, next);
  }, []);

  const addDiaperLog = useCallback(
    (type: DiaperLog['type'], note?: string, loggedAt?: string): DiaperLog => {
      const entry: DiaperLog = {
        id: generateId('diaper'),
        type,
        loggedAt: loggedAt ?? new Date().toISOString(),
        note,
      };
      const next = [entry, ...diaperLogsRef.current];
      diaperLogsRef.current = next;
      setDiaperLogs(next);
      writeJson(STORAGE_KEYS.diaperLogs, next);
      return entry;
    },
    []
  );

  const restoreDiaperLog = useCallback((entry: DiaperLog) => {
    const prev = diaperLogsRef.current;
    if (prev.some((d) => d.id === entry.id)) return;
    const next = [entry, ...prev].sort((a, b) => compareIsoDesc(a.loggedAt, b.loggedAt));
    diaperLogsRef.current = next;
    setDiaperLogs(next);
    writeJson(STORAGE_KEYS.diaperLogs, next);
  }, []);

  const updateDiaperLog = useCallback((id: string, patch: Partial<Omit<DiaperLog, 'id'>>) => {
    const next = diaperLogsRef.current.map((item) => (item.id === id ? { ...item, ...patch } : item));
    diaperLogsRef.current = next;
    setDiaperLogs(next);
    writeJson(STORAGE_KEYS.diaperLogs, next);
  }, []);

  const deleteDiaperLog = useCallback((id: string) => {
    const next = diaperLogsRef.current.filter((item) => item.id !== id);
    diaperLogsRef.current = next;
    setDiaperLogs(next);
    writeJson(STORAGE_KEYS.diaperLogs, next);
  }, []);

  const addGrowthEntry = useCallback((input: Omit<GrowthEntry, 'id'>): GrowthEntry => {
    const entry: GrowthEntry = { ...input, id: generateId('growth') };
    const next = [...growthLogsRef.current, entry].sort((a, b) => a.date.localeCompare(b.date));
    growthLogsRef.current = next;
    setGrowthLogs(next);
    writeJson(STORAGE_KEYS.growthLogs, next);
    return entry;
  }, []);

  const updateGrowthEntry = useCallback((id: string, patch: Partial<Omit<GrowthEntry, 'id'>>) => {
    const next = growthLogsRef.current
      .map((item) => (item.id === id ? { ...item, ...patch } : item))
      .sort((a, b) => a.date.localeCompare(b.date));
    growthLogsRef.current = next;
    setGrowthLogs(next);
    writeJson(STORAGE_KEYS.growthLogs, next);
  }, []);

  const deleteGrowthEntry = useCallback((id: string) => {
    const next = growthLogsRef.current.filter((item) => item.id !== id);
    growthLogsRef.current = next;
    setGrowthLogs(next);
    writeJson(STORAGE_KEYS.growthLogs, next);
  }, []);

  const logMeal = useCallback((foodId: string, slot: MealLog['slot']): MealLog => {
    const now = new Date();
    const entry: MealLog = {
      id: generateId('meal'),
      foodId,
      slot,
      loggedAt: now.toISOString(),
      dateKey: toLocalDateKey(now),
    };
    const next = [entry, ...mealLogsRef.current];
    mealLogsRef.current = next;
    setMealLogs(next);
    writeJson(STORAGE_KEYS.mealLogs, next);
    return entry;
  }, []);

  const restoreMealLog = useCallback((entry: MealLog) => {
    const prev = mealLogsRef.current;
    if (prev.some((m) => m.id === entry.id)) return;
    const next = [entry, ...prev].sort((a, b) => compareIsoDesc(a.loggedAt, b.loggedAt));
    mealLogsRef.current = next;
    setMealLogs(next);
    writeJson(STORAGE_KEYS.mealLogs, next);
  }, []);

  const removeMealLog = useCallback((id: string) => {
    const next = mealLogsRef.current.filter((m) => m.id !== id);
    mealLogsRef.current = next;
    setMealLogs(next);
    writeJson(STORAGE_KEYS.mealLogs, next);
  }, []);

  const updateTriedFood = useCallback((record: TriedFoodRecord) => {
    const next = { ...triedFoodsRef.current, [record.foodId]: record };
    triedFoodsRef.current = next;
    setTriedFoods(next);
    writeJson(STORAGE_KEYS.triedFoods, next);
  }, []);

  const toggleDailyChecklist = useCallback(
    (
      dateKey: string,
      field: 'vitD3Given' | 'ironDropsGiven' | 'momMealTaken' | 'momStretched' | 'momRested'
    ) => {
      const prev = checklistsRef.current;
      const current = prev[dateKey] ?? {
        dateKey,
        vitD3Given: false,
        ironDropsGiven: false,
        momWaterGlasses: 0,
        momMealTaken: false,
        momStretched: false,
        momRested: false,
      };
      const next = {
        ...prev,
        [dateKey]: { ...current, [field]: !current[field] },
      };
      checklistsRef.current = next;
      setChecklists(next);
      writeJson(STORAGE_KEYS.checklists, next);
    },
    []
  );

  const adjustMomWater = useCallback((dateKey: string, delta: number) => {
    const prev = checklistsRef.current;
    const current = prev[dateKey] ?? {
      dateKey,
      vitD3Given: false,
      ironDropsGiven: false,
      momWaterGlasses: 0,
    };
    const nextCount = Math.max(0, Math.min(16, (current.momWaterGlasses ?? 0) + delta));
    const next = {
      ...prev,
      [dateKey]: { ...current, momWaterGlasses: nextCount },
    };
    checklistsRef.current = next;
    setChecklists(next);
    writeJson(STORAGE_KEYS.checklists, next);
  }, []);

  const toggleGuideBookmark = useCallback((topicId: string) => {
    const prev = bookmarkedGuideIdsRef.current;
    const exists = prev.includes(topicId);
    const next = exists ? prev.filter((id) => id !== topicId) : [topicId, ...prev];
    bookmarkedGuideIdsRef.current = next;
    setBookmarkedGuideIds(next);
    writeJson(STORAGE_KEYS.bookmarkedGuides, next);
  }, []);

  const logVaccine = useCallback((record: VaccineRecord) => {
    const next = { ...vaccineRecordsRef.current, [record.vaccineId]: record };
    vaccineRecordsRef.current = next;
    setVaccineRecords(next);
    writeJson(STORAGE_KEYS.vaccineRecords, next);
  }, []);

  const logVaccinesBatch = useCallback((records: VaccineRecord[]) => {
    if (records.length === 0) return;
    const next = { ...vaccineRecordsRef.current };
    for (const r of records) {
      next[r.vaccineId] = r;
    }
    vaccineRecordsRef.current = next;
    setVaccineRecords(next);
    writeJson(STORAGE_KEYS.vaccineRecords, next);
  }, []);

  const removeVaccineRecord = useCallback((vaccineId: string) => {
    const next = { ...vaccineRecordsRef.current };
    delete next[vaccineId];
    vaccineRecordsRef.current = next;
    setVaccineRecords(next);
    writeJson(STORAGE_KEYS.vaccineRecords, next);
  }, []);

  const appendChatMessages = useCallback((messages: ChatMessage[]) => {
    const next = [...chatMessagesRef.current, ...messages].slice(-80);
    chatMessagesRef.current = next;
    setChatMessages(next);
    writeJson(STORAGE_KEYS.chatMessages, next);
  }, []);

  const clearChatMessages = useCallback(() => {
    chatMessagesRef.current = [];
    setChatMessages([]);
    writeJson(STORAGE_KEYS.chatMessages, []);
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      const next = { ...settingsRef.current, ...patch };
      settingsRef.current = next;
      setSettings(next);
      writeJson(STORAGE_KEYS.settings, next);

      if (patch.feedRemindersEnabled === false) {
        void cancelFeedReminders();
      } else if (patch.feedRemindersEnabled === true) {
        scheduleReminderIfEnabled(profileRef.current, next);
      }

      if (patch.vitD3ReminderEnabled === false) {
        void cancelVitD3Reminder();
      } else if (
        patch.vitD3ReminderEnabled === true ||
        (next.vitD3ReminderEnabled &&
          (patch.vitD3ReminderHour !== undefined || patch.vitD3ReminderMinute !== undefined))
      ) {
        void scheduleDailyVitD3Reminder(
          next.vitD3ReminderHour,
          next.vitD3ReminderMinute,
          profileRef.current?.name || 'baby'
        );
      }
    },
    [scheduleReminderIfEnabled]
  );

  const startOrResumeTimer = useCallback((side: BreastSide) => {
    const now = Date.now();
    const prev = activeTimerRef.current;
    let next: ActiveBreastTimer;
    if (!prev) {
      next = {
        isRunning: true,
        activeSide: side,
        segmentStartedAt: now,
        sessionStartedAt: now,
        leftAccumulatedSeconds: 0,
        rightAccumulatedSeconds: 0,
      };
    } else if (prev.isRunning) {
      return;
    } else {
      next = {
        ...prev,
        isRunning: true,
        activeSide: side,
        segmentStartedAt: now,
      };
    }
    activeTimerRef.current = next;
    setActiveTimer(next);
    writeJson(STORAGE_KEYS.activeTimer, next);
    void showOngoingNursingNotification(next.activeSide, next.sessionStartedAt);
  }, []);

  const pauseTimer = useCallback(() => {
    const now = Date.now();
    const prev = activeTimerRef.current;
    if (!prev || !prev.isRunning || !prev.segmentStartedAt) return;
    const elapsed = Math.max(0, Math.floor((now - prev.segmentStartedAt) / 1000));
    const next: ActiveBreastTimer = {
      ...prev,
      isRunning: false,
      segmentStartedAt: null,
      leftAccumulatedSeconds:
        prev.activeSide === 'left'
          ? prev.leftAccumulatedSeconds + elapsed
          : prev.leftAccumulatedSeconds,
      rightAccumulatedSeconds:
        prev.activeSide === 'right'
          ? prev.rightAccumulatedSeconds + elapsed
          : prev.rightAccumulatedSeconds,
    };
    activeTimerRef.current = next;
    setActiveTimer(next);
    writeJson(STORAGE_KEYS.activeTimer, next);
    void dismissOngoingNursingNotification();
  }, []);

  const switchTimerSide = useCallback((nextSide: BreastSide) => {
    const now = Date.now();
    const prev = activeTimerRef.current;
    if (!prev) {
      const started: ActiveBreastTimer = {
        isRunning: true,
        activeSide: nextSide,
        segmentStartedAt: now,
        sessionStartedAt: now,
        leftAccumulatedSeconds: 0,
        rightAccumulatedSeconds: 0,
      };
      activeTimerRef.current = started;
      setActiveTimer(started);
      writeJson(STORAGE_KEYS.activeTimer, started);
      void showOngoingNursingNotification(started.activeSide, started.sessionStartedAt);
      return;
    }
    const elapsed =
      prev.isRunning && prev.segmentStartedAt
        ? Math.max(0, Math.floor((now - prev.segmentStartedAt) / 1000))
        : 0;
    const next: ActiveBreastTimer = {
      ...prev,
      activeSide: nextSide,
      segmentStartedAt: prev.isRunning ? now : null,
      leftAccumulatedSeconds:
        prev.activeSide === 'left'
          ? prev.leftAccumulatedSeconds + elapsed
          : prev.leftAccumulatedSeconds,
      rightAccumulatedSeconds:
        prev.activeSide === 'right'
          ? prev.rightAccumulatedSeconds + elapsed
          : prev.rightAccumulatedSeconds,
    };
    activeTimerRef.current = next;
    setActiveTimer(next);
    writeJson(STORAGE_KEYS.activeTimer, next);
    if (next.isRunning) {
      void showOngoingNursingNotification(next.activeSide, next.sessionStartedAt);
    }
  }, []);

  const updateActiveTimerDraft = useCallback(
    (
      patch: Partial<
        Pick<ActiveBreastTimer, 'draftBurped' | 'draftSpitUp' | 'draftMood' | 'draftNote'>
      >
    ) => {
      const prev = activeTimerRef.current;
      if (!prev) return;
      const next: ActiveBreastTimer = { ...prev, ...patch };
      activeTimerRef.current = next;
      setActiveTimer(next);
      writeJson(STORAGE_KEYS.activeTimer, next);
    },
    []
  );

  const discardTimer = useCallback(() => {
    activeTimerRef.current = null;
    setActiveTimer(null);
    writeJson(STORAGE_KEYS.activeTimer, null);
    void dismissOngoingNursingNotification();
  }, []);

  const finishTimerAndSave = useCallback(
    (extra?: Partial<Pick<FeedLog, 'burped' | 'spitUp' | 'mood' | 'note'>>): FeedLog | null => {
      if (finishingTimerRef.current) return null;
      const timer = activeTimerRef.current;
      if (!timer) return null;

      finishingTimerRef.current = true;
      try {
        const now = Date.now();
        const elapsed =
          timer.isRunning && timer.segmentStartedAt
            ? Math.max(0, Math.floor((now - timer.segmentStartedAt) / 1000))
            : 0;
        const leftSeconds =
          timer.leftAccumulatedSeconds + (timer.activeSide === 'left' ? elapsed : 0);
        const rightSeconds =
          timer.rightAccumulatedSeconds + (timer.activeSide === 'right' ? elapsed : 0);

        const isZero = leftSeconds === 0 && rightSeconds === 0;
        const finalLeft = isZero && timer.activeSide === 'left' ? 60 : leftSeconds;
        const finalRight = isZero && timer.activeSide === 'right' ? 60 : rightSeconds;

        // Clear timer before saving so rapid double-taps can never duplicate a feed log (QA-7).
        activeTimerRef.current = null;
        setActiveTimer(null);
        writeJson(STORAGE_KEYS.activeTimer, null);
        void dismissOngoingNursingNotification();

        return addFeedLog({
          type: 'breast',
          startedAt: new Date(timer.sessionStartedAt).toISOString(),
          endedAt: new Date(now).toISOString(),
          leftSeconds: finalLeft,
          rightSeconds: finalRight,
          lastSide: timer.activeSide,
          utensil: 'breast',
          burped: extra?.burped ?? false,
          spitUp: extra?.spitUp ?? 'none',
          mood: extra?.mood ?? 'calm',
          note: extra?.note,
        });
      } finally {
        finishingTimerRef.current = false;
      }
    },
    [addFeedLog]
  );

  const loadDemoData = useCallback(() => {
    const demo = buildDemoData();
    const nextFeeds = [...demo.feedLogs, ...feedLogsRef.current.filter((f) => !f.id.startsWith('demo_'))];
    const nextDiapers = [...demo.diaperLogs, ...diaperLogsRef.current.filter((d) => !d.id.startsWith('demo_'))];
    const nextGrowth = [...demo.growthLogs, ...growthLogsRef.current.filter((g) => !g.id.startsWith('demo_'))].sort(
      (a, b) => a.date.localeCompare(b.date)
    );
    const nextSettings = { ...settingsRef.current, isDemoDataLoaded: true };

    feedLogsRef.current = nextFeeds;
    diaperLogsRef.current = nextDiapers;
    growthLogsRef.current = nextGrowth;
    settingsRef.current = nextSettings;

    setFeedLogs(nextFeeds);
    setDiaperLogs(nextDiapers);
    setGrowthLogs(nextGrowth);
    setSettings(nextSettings);

    writeJson(STORAGE_KEYS.feedLogs, nextFeeds);
    writeJson(STORAGE_KEYS.diaperLogs, nextDiapers);
    writeJson(STORAGE_KEYS.growthLogs, nextGrowth);
    writeJson(STORAGE_KEYS.settings, nextSettings);
  }, []);

  const clearDemoData = useCallback(() => {
    const nextFeeds = feedLogsRef.current.filter((f) => !f.id.startsWith('demo_'));
    const nextDiapers = diaperLogsRef.current.filter((d) => !d.id.startsWith('demo_'));
    const nextGrowth = growthLogsRef.current.filter((g) => !g.id.startsWith('demo_'));
    const nextSettings = { ...settingsRef.current, isDemoDataLoaded: false };

    feedLogsRef.current = nextFeeds;
    diaperLogsRef.current = nextDiapers;
    growthLogsRef.current = nextGrowth;
    settingsRef.current = nextSettings;

    setFeedLogs(nextFeeds);
    setDiaperLogs(nextDiapers);
    setGrowthLogs(nextGrowth);
    setSettings(nextSettings);

    writeJson(STORAGE_KEYS.feedLogs, nextFeeds);
    writeJson(STORAGE_KEYS.diaperLogs, nextDiapers);
    writeJson(STORAGE_KEYS.growthLogs, nextGrowth);
    writeJson(STORAGE_KEYS.settings, nextSettings);
  }, []);

  const importBackupData = useCallback((backup: AppDataBackup) => {
    const sortedGrowth = [...backup.growthLogs].sort((a, b) => a.date.localeCompare(b.date));
    const nextSettings = { ...DEFAULT_SETTINGS, ...backup.settings };
    const nextBookmarks = Array.isArray(backup.bookmarkedGuideIds) ? backup.bookmarkedGuideIds : [];
    const nextVaccines = backup.vaccineRecords ?? {};

    profileRef.current = backup.profile;
    feedLogsRef.current = backup.feedLogs;
    diaperLogsRef.current = backup.diaperLogs;
    growthLogsRef.current = sortedGrowth;
    mealLogsRef.current = backup.mealLogs;
    triedFoodsRef.current = backup.triedFoods;
    checklistsRef.current = backup.checklists;
    chatMessagesRef.current = backup.chatMessages;
    settingsRef.current = nextSettings;
    activeTimerRef.current = null;
    bookmarkedGuideIdsRef.current = nextBookmarks;
    vaccineRecordsRef.current = nextVaccines;

    setProfile(backup.profile);
    setFeedLogs(backup.feedLogs);
    setDiaperLogs(backup.diaperLogs);
    setGrowthLogs(sortedGrowth);
    setMealLogs(backup.mealLogs);
    setTriedFoods(backup.triedFoods);
    setChecklists(backup.checklists);
    setChatMessages(backup.chatMessages);
    setSettings(nextSettings);
    setActiveTimer(null);
    setBookmarkedGuideIds(nextBookmarks);
    setVaccineRecords(nextVaccines);
    setQueuedChatPrompt(null);

    writeJson(STORAGE_KEYS.profile, backup.profile);
    writeJson(STORAGE_KEYS.feedLogs, backup.feedLogs);
    writeJson(STORAGE_KEYS.diaperLogs, backup.diaperLogs);
    writeJson(STORAGE_KEYS.growthLogs, sortedGrowth);
    writeJson(STORAGE_KEYS.mealLogs, backup.mealLogs);
    writeJson(STORAGE_KEYS.triedFoods, backup.triedFoods);
    writeJson(STORAGE_KEYS.checklists, backup.checklists);
    writeJson(STORAGE_KEYS.chatMessages, backup.chatMessages);
    writeJson(STORAGE_KEYS.settings, nextSettings);
    writeJson(STORAGE_KEYS.activeTimer, null);
    writeJson(STORAGE_KEYS.bookmarkedGuides, nextBookmarks);
    writeJson(STORAGE_KEYS.vaccineRecords, nextVaccines);

    void dismissOngoingNursingNotification();
    if (nextSettings.feedRemindersEnabled && backup.profile) {
      const age = getBabyAgeBreakdown(backup.profile.dob);
      const mins =
        backup.profile.targetFeedIntervalMins && backup.profile.targetFeedIntervalMins > 0
          ? backup.profile.targetFeedIntervalMins
          : getDefaultFeedIntervalMins(age.months, age.totalDays);
      void scheduleNextFeedReminder(mins, backup.profile.name || 'baby');
    } else {
      void cancelFeedReminders();
    }
    if (nextSettings.vitD3ReminderEnabled) {
      void scheduleDailyVitD3Reminder(
        nextSettings.vitD3ReminderHour,
        nextSettings.vitD3ReminderMinute,
        backup.profile?.name || 'baby'
      );
    } else {
      void cancelVitD3Reminder();
    }
    // Vaccine due reminder re-syncs automatically via the useEffect above.
  }, []);

  const resetAllData = useCallback(() => {
    clearAllAppData();
    void cancelFeedReminders();
    void cancelVitD3Reminder();
    void cancelVaccineDueReminder();
    void dismissOngoingNursingNotification();

    profileRef.current = null;
    feedLogsRef.current = [];
    diaperLogsRef.current = [];
    growthLogsRef.current = [];
    mealLogsRef.current = [];
    triedFoodsRef.current = {};
    checklistsRef.current = {};
    chatMessagesRef.current = [];
    settingsRef.current = DEFAULT_SETTINGS;
    activeTimerRef.current = null;
    bookmarkedGuideIdsRef.current = [];
    vaccineRecordsRef.current = {};

    setProfile(null);
    setFeedLogs([]);
    setDiaperLogs([]);
    setGrowthLogs([]);
    setMealLogs([]);
    setTriedFoods({});
    setChecklists({});
    setChatMessages([]);
    setSettings(DEFAULT_SETTINGS);
    setActiveTimer(null);
    setBookmarkedGuideIds([]);
    setVaccineRecords({});
    setQueuedChatPrompt(null);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      hydrated,
      effectiveScheme,
      profile,
      feedLogs,
      diaperLogs,
      growthLogs,
      mealLogs,
      triedFoods,
      checklists,
      chatMessages,
      settings,
      activeTimer,
      bookmarkedGuideIds,
      vaccineRecords,
      queuedChatPrompt,
      queueChatPrompt,
      clearQueuedChatPrompt,
      saveProfile,
      addFeedLog,
      restoreFeedLog,
      updateFeedLog,
      deleteFeedLog,
      addDiaperLog,
      restoreDiaperLog,
      updateDiaperLog,
      deleteDiaperLog,
      addGrowthEntry,
      updateGrowthEntry,
      deleteGrowthEntry,
      logMeal,
      restoreMealLog,
      removeMealLog,
      updateTriedFood,
      toggleDailyChecklist,
      adjustMomWater,
      toggleGuideBookmark,
      logVaccine,
      logVaccinesBatch,
      removeVaccineRecord,
      appendChatMessages,
      clearChatMessages,
      updateSettings,
      startOrResumeTimer,
      pauseTimer,
      switchTimerSide,
      updateActiveTimerDraft,
      discardTimer,
      finishTimerAndSave,
      loadDemoData,
      clearDemoData,
      importBackupData,
      resetAllData,
    }),
    [
      hydrated,
      effectiveScheme,
      profile,
      feedLogs,
      diaperLogs,
      growthLogs,
      mealLogs,
      triedFoods,
      checklists,
      chatMessages,
      settings,
      activeTimer,
      bookmarkedGuideIds,
      vaccineRecords,
      queuedChatPrompt,
      queueChatPrompt,
      clearQueuedChatPrompt,
      saveProfile,
      addFeedLog,
      restoreFeedLog,
      updateFeedLog,
      deleteFeedLog,
      addDiaperLog,
      restoreDiaperLog,
      updateDiaperLog,
      deleteDiaperLog,
      addGrowthEntry,
      updateGrowthEntry,
      deleteGrowthEntry,
      logMeal,
      restoreMealLog,
      removeMealLog,
      updateTriedFood,
      toggleDailyChecklist,
      adjustMomWater,
      toggleGuideBookmark,
      logVaccine,
      logVaccinesBatch,
      removeVaccineRecord,
      appendChatMessages,
      clearChatMessages,
      updateSettings,
      startOrResumeTimer,
      pauseTimer,
      switchTimerSide,
      updateActiveTimerDraft,
      discardTimer,
      finishTimerAndSave,
      loadDemoData,
      clearDemoData,
      importBackupData,
      resetAllData,
    ]
  );

  return <AppContext value={value}>{children}</AppContext>;
}

export function useApp(): AppContextValue {
  const ctx = use(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}

export function useT(): TranslationStrings {
  const { settings } = useApp();
  return TRANSLATIONS[settings.language ?? 'en'] ?? TRANSLATIONS.en;
}
