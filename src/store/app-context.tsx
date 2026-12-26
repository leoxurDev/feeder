import { createContext, use, useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { AppState, useColorScheme as useSystemColorScheme } from 'react-native';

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
import { getNextPriorityVaccines } from '@/data/indian-vaccines';
import { TRANSLATIONS, type TranslationStrings } from '@/i18n/translations';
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
  consumeQueuedChatPrompt: () => string | null;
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
  discardTimer: () => void;
  finishTimerAndSave: (extra?: Partial<Pick<FeedLog, 'burped' | 'spitUp' | 'mood' | 'note'>>) => FeedLog | null;
  loadDemoData: () => void;
  clearDemoData: () => void;
  importBackupData: (backup: AppDataBackup) => void;
  resetAllData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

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

  const queueChatPrompt = useCallback((prompt: string) => {
    setQueuedChatPrompt(prompt);
  }, []);

  const consumeQueuedChatPrompt = useCallback((): string | null => {
    let value: string | null = null;
    setQueuedChatPrompt((prev) => {
      value = prev;
      return null;
    });
    return value;
  }, []);

  useEffect(() => {
    const snap = loadPersistedState();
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
    push();
    const id = setInterval(push, 60_000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        push();
        reloadNativeWidgets();
      }
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [hydrated, profile, feedLogs, diaperLogs, checklists, activeTimer, vaccineRecords, settings]);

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
      const next: BabyProfile = {
        ...input,
        id: profile?.id ?? generateId('baby'),
        createdAt: profile?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };
      setProfile(next);
      writeJson(STORAGE_KEYS.profile, next);
      return next;
    },
    [profile]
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
      setFeedLogs((prev) => {
        const next = [entry, ...prev];
        writeJson(STORAGE_KEYS.feedLogs, next);
        return next;
      });
      scheduleReminderIfEnabled(profile, settings);
      return entry;
    },
    [profile, scheduleReminderIfEnabled, settings]
  );

  const restoreFeedLog = useCallback((entry: FeedLog) => {
    setFeedLogs((prev) => {
      if (prev.some((f) => f.id === entry.id)) return prev;
      const next = [entry, ...prev].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
      writeJson(STORAGE_KEYS.feedLogs, next);
      return next;
    });
  }, []);

  const updateFeedLog = useCallback((id: string, patch: Partial<Omit<FeedLog, 'id'>>) => {
    setFeedLogs((prev) => {
      const next = prev.map((item) => (item.id === id ? { ...item, ...patch } : item));
      writeJson(STORAGE_KEYS.feedLogs, next);
      return next;
    });
  }, []);

  const deleteFeedLog = useCallback((id: string) => {
    setFeedLogs((prev) => {
      const next = prev.filter((item) => item.id !== id);
      writeJson(STORAGE_KEYS.feedLogs, next);
      return next;
    });
  }, []);

  const addDiaperLog = useCallback(
    (type: DiaperLog['type'], note?: string, loggedAt?: string): DiaperLog => {
      const entry: DiaperLog = {
        id: generateId('diaper'),
        type,
        loggedAt: loggedAt ?? new Date().toISOString(),
        note,
      };
      setDiaperLogs((prev) => {
        const next = [entry, ...prev];
        writeJson(STORAGE_KEYS.diaperLogs, next);
        return next;
      });
      return entry;
    },
    []
  );

  const restoreDiaperLog = useCallback((entry: DiaperLog) => {
    setDiaperLogs((prev) => {
      if (prev.some((d) => d.id === entry.id)) return prev;
      const next = [entry, ...prev].sort((a, b) => b.loggedAt.localeCompare(a.loggedAt));
      writeJson(STORAGE_KEYS.diaperLogs, next);
      return next;
    });
  }, []);

  const updateDiaperLog = useCallback((id: string, patch: Partial<Omit<DiaperLog, 'id'>>) => {
    setDiaperLogs((prev) => {
      const next = prev.map((item) => (item.id === id ? { ...item, ...patch } : item));
      writeJson(STORAGE_KEYS.diaperLogs, next);
      return next;
    });
  }, []);

  const deleteDiaperLog = useCallback((id: string) => {
    setDiaperLogs((prev) => {
      const next = prev.filter((item) => item.id !== id);
      writeJson(STORAGE_KEYS.diaperLogs, next);
      return next;
    });
  }, []);

  const addGrowthEntry = useCallback((input: Omit<GrowthEntry, 'id'>): GrowthEntry => {
    const entry: GrowthEntry = { ...input, id: generateId('growth') };
    setGrowthLogs((prev) => {
      const next = [...prev, entry].sort((a, b) => a.date.localeCompare(b.date));
      writeJson(STORAGE_KEYS.growthLogs, next);
      return next;
    });
    return entry;
  }, []);

  const updateGrowthEntry = useCallback((id: string, patch: Partial<Omit<GrowthEntry, 'id'>>) => {
    setGrowthLogs((prev) => {
      const next = prev
        .map((item) => (item.id === id ? { ...item, ...patch } : item))
        .sort((a, b) => a.date.localeCompare(b.date));
      writeJson(STORAGE_KEYS.growthLogs, next);
      return next;
    });
  }, []);

  const deleteGrowthEntry = useCallback((id: string) => {
    setGrowthLogs((prev) => {
      const next = prev.filter((item) => item.id !== id);
      writeJson(STORAGE_KEYS.growthLogs, next);
      return next;
    });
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
    setMealLogs((prev) => {
      const next = [entry, ...prev];
      writeJson(STORAGE_KEYS.mealLogs, next);
      return next;
    });
    return entry;
  }, []);

  const restoreMealLog = useCallback((entry: MealLog) => {
    setMealLogs((prev) => {
      if (prev.some((m) => m.id === entry.id)) return prev;
      const next = [entry, ...prev].sort((a, b) => b.loggedAt.localeCompare(a.loggedAt));
      writeJson(STORAGE_KEYS.mealLogs, next);
      return next;
    });
  }, []);

  const removeMealLog = useCallback((id: string) => {
    setMealLogs((prev) => {
      const next = prev.filter((m) => m.id !== id);
      writeJson(STORAGE_KEYS.mealLogs, next);
      return next;
    });
  }, []);

  const updateTriedFood = useCallback((record: TriedFoodRecord) => {
    setTriedFoods((prev) => {
      const next = { ...prev, [record.foodId]: record };
      writeJson(STORAGE_KEYS.triedFoods, next);
      return next;
    });
  }, []);

  const toggleDailyChecklist = useCallback(
    (
      dateKey: string,
      field: 'vitD3Given' | 'ironDropsGiven' | 'momMealTaken' | 'momStretched' | 'momRested'
    ) => {
      setChecklists((prev) => {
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
        writeJson(STORAGE_KEYS.checklists, next);
        return next;
      });
    },
    []
  );

  const adjustMomWater = useCallback((dateKey: string, delta: number) => {
    setChecklists((prev) => {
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
      writeJson(STORAGE_KEYS.checklists, next);
      return next;
    });
  }, []);

  const toggleGuideBookmark = useCallback((topicId: string) => {
    setBookmarkedGuideIds((prev) => {
      const exists = prev.includes(topicId);
      const next = exists ? prev.filter((id) => id !== topicId) : [topicId, ...prev];
      writeJson(STORAGE_KEYS.bookmarkedGuides, next);
      return next;
    });
  }, []);

  const syncVaccineReminder = useCallback(
    (
      nextRecords: Record<string, VaccineRecord>,
      targetProfile: BabyProfile | null,
      targetSettings: AppSettings
    ) => {
      if (!targetProfile || !targetSettings.vaccineRemindersEnabled || targetSettings.vaccineTrackingEnabled === false) {
        void cancelVaccineDueReminder();
        return;
      }
      const next = getNextPriorityVaccines(targetProfile.dob, nextRecords);
      const first = next.nextMilestoneItems[0];
      if (first && next.nextMilestoneDateKey) {
        void scheduleVaccineDueReminder(
          `${first.item.stageLabel}: ${first.item.shortName}`,
          next.nextMilestoneDateKey,
          targetProfile.name || 'baby'
        );
      } else {
        void cancelVaccineDueReminder();
      }
    },
    []
  );

  const logVaccine = useCallback(
    (record: VaccineRecord) => {
      setVaccineRecords((prev) => {
        const next = { ...prev, [record.vaccineId]: record };
        writeJson(STORAGE_KEYS.vaccineRecords, next);
        syncVaccineReminder(next, profile, settings);
        return next;
      });
    },
    [profile, settings, syncVaccineReminder]
  );

  const logVaccinesBatch = useCallback(
    (records: VaccineRecord[]) => {
      if (records.length === 0) return;
      setVaccineRecords((prev) => {
        const next = { ...prev };
        for (const r of records) {
          next[r.vaccineId] = r;
        }
        writeJson(STORAGE_KEYS.vaccineRecords, next);
        syncVaccineReminder(next, profile, settings);
        return next;
      });
    },
    [profile, settings, syncVaccineReminder]
  );

  const removeVaccineRecord = useCallback(
    (vaccineId: string) => {
      setVaccineRecords((prev) => {
        const next = { ...prev };
        delete next[vaccineId];
        writeJson(STORAGE_KEYS.vaccineRecords, next);
        syncVaccineReminder(next, profile, settings);
        return next;
      });
    },
    [profile, settings, syncVaccineReminder]
  );

  const appendChatMessages = useCallback((messages: ChatMessage[]) => {
    setChatMessages((prev) => {
      const next = [...prev, ...messages].slice(-80);
      writeJson(STORAGE_KEYS.chatMessages, next);
      return next;
    });
  }, []);

  const clearChatMessages = useCallback(() => {
    setChatMessages([]);
    writeJson(STORAGE_KEYS.chatMessages, []);
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        writeJson(STORAGE_KEYS.settings, next);
        if (patch.feedRemindersEnabled === false) {
          void cancelFeedReminders();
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
            profile?.name || 'baby'
          );
        }
        if (
          patch.vaccineRemindersEnabled !== undefined ||
          patch.vaccineTrackingEnabled !== undefined
        ) {
          syncVaccineReminder(vaccineRecords, profile, next);
        }
        return next;
      });
    },
    [profile, syncVaccineReminder, vaccineRecords]
  );

  const startOrResumeTimer = useCallback((side: BreastSide) => {
    const now = Date.now();
    setActiveTimer((prev) => {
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
        return prev;
      } else {
        next = {
          ...prev,
          isRunning: true,
          activeSide: side,
          segmentStartedAt: now,
        };
      }
      writeJson(STORAGE_KEYS.activeTimer, next);
      void showOngoingNursingNotification(next.activeSide, next.sessionStartedAt);
      return next;
    });
  }, []);

  const pauseTimer = useCallback(() => {
    const now = Date.now();
    setActiveTimer((prev) => {
      if (!prev || !prev.isRunning || !prev.segmentStartedAt) return prev;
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
      writeJson(STORAGE_KEYS.activeTimer, next);
      void dismissOngoingNursingNotification();
      return next;
    });
  }, []);

  const switchTimerSide = useCallback((nextSide: BreastSide) => {
    const now = Date.now();
    setActiveTimer((prev) => {
      if (!prev) {
        const started: ActiveBreastTimer = {
          isRunning: true,
          activeSide: nextSide,
          segmentStartedAt: now,
          sessionStartedAt: now,
          leftAccumulatedSeconds: 0,
          rightAccumulatedSeconds: 0,
        };
        writeJson(STORAGE_KEYS.activeTimer, started);
        void showOngoingNursingNotification(started.activeSide, started.sessionStartedAt);
        return started;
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
      writeJson(STORAGE_KEYS.activeTimer, next);
      if (next.isRunning) {
        void showOngoingNursingNotification(next.activeSide, next.sessionStartedAt);
      }
      return next;
    });
  }, []);

  const discardTimer = useCallback(() => {
    setActiveTimer(null);
    writeJson(STORAGE_KEYS.activeTimer, null);
    void dismissOngoingNursingNotification();
  }, []);

  const finishTimerAndSave = useCallback(
    (extra?: Partial<Pick<FeedLog, 'burped' | 'spitUp' | 'mood' | 'note'>>): FeedLog | null => {
      if (!activeTimer) return null;
      const now = Date.now();
      const elapsed =
        activeTimer.isRunning && activeTimer.segmentStartedAt
          ? Math.max(0, Math.floor((now - activeTimer.segmentStartedAt) / 1000))
          : 0;
      const leftSeconds =
        activeTimer.leftAccumulatedSeconds + (activeTimer.activeSide === 'left' ? elapsed : 0);
      const rightSeconds =
        activeTimer.rightAccumulatedSeconds + (activeTimer.activeSide === 'right' ? elapsed : 0);

      const finalLeft = leftSeconds === 0 && rightSeconds === 0 ? 60 : leftSeconds;
      const entry = addFeedLog({
        type: 'breast',
        startedAt: new Date(activeTimer.sessionStartedAt).toISOString(),
        endedAt: new Date(now).toISOString(),
        leftSeconds: finalLeft,
        rightSeconds,
        lastSide: activeTimer.activeSide,
        utensil: 'breast',
        burped: extra?.burped ?? false,
        spitUp: extra?.spitUp ?? 'none',
        mood: extra?.mood ?? 'calm',
        note: extra?.note,
      });

      setActiveTimer(null);
      writeJson(STORAGE_KEYS.activeTimer, null);
      void dismissOngoingNursingNotification();
      return entry;
    },
    [activeTimer, addFeedLog]
  );

  const loadDemoData = useCallback(() => {
    const demo = buildDemoData();
    setFeedLogs((prev) => {
      const merged = [...demo.feedLogs, ...prev.filter((f) => !f.id.startsWith('demo_'))];
      writeJson(STORAGE_KEYS.feedLogs, merged);
      return merged;
    });
    setDiaperLogs((prev) => {
      const merged = [...demo.diaperLogs, ...prev.filter((d) => !d.id.startsWith('demo_'))];
      writeJson(STORAGE_KEYS.diaperLogs, merged);
      return merged;
    });
    setGrowthLogs((prev) => {
      const merged = [...demo.growthLogs, ...prev.filter((g) => !g.id.startsWith('demo_'))].sort(
        (a, b) => a.date.localeCompare(b.date)
      );
      writeJson(STORAGE_KEYS.growthLogs, merged);
      return merged;
    });
    setSettings((prev) => {
      const next = { ...prev, isDemoDataLoaded: true };
      writeJson(STORAGE_KEYS.settings, next);
      return next;
    });
  }, []);

  const clearDemoData = useCallback(() => {
    setFeedLogs((prev) => {
      const next = prev.filter((f) => !f.id.startsWith('demo_'));
      writeJson(STORAGE_KEYS.feedLogs, next);
      return next;
    });
    setDiaperLogs((prev) => {
      const next = prev.filter((d) => !d.id.startsWith('demo_'));
      writeJson(STORAGE_KEYS.diaperLogs, next);
      return next;
    });
    setGrowthLogs((prev) => {
      const next = prev.filter((g) => !g.id.startsWith('demo_'));
      writeJson(STORAGE_KEYS.growthLogs, next);
      return next;
    });
    setSettings((prev) => {
      const next = { ...prev, isDemoDataLoaded: false };
      writeJson(STORAGE_KEYS.settings, next);
      return next;
    });
  }, []);

  const importBackupData = useCallback((backup: AppDataBackup) => {
    setProfile(backup.profile);
    setFeedLogs(backup.feedLogs);
    setDiaperLogs(backup.diaperLogs);
    setGrowthLogs(backup.growthLogs);
    setMealLogs(backup.mealLogs);
    setTriedFoods(backup.triedFoods);
    setChecklists(backup.checklists);
    setChatMessages(backup.chatMessages);
    setSettings({ ...DEFAULT_SETTINGS, ...backup.settings });
    setBookmarkedGuideIds(Array.isArray(backup.bookmarkedGuideIds) ? backup.bookmarkedGuideIds : []);
    const nextVaccines = backup.vaccineRecords ?? {};
    setVaccineRecords(nextVaccines);

    writeJson(STORAGE_KEYS.profile, backup.profile);
    writeJson(STORAGE_KEYS.feedLogs, backup.feedLogs);
    writeJson(STORAGE_KEYS.diaperLogs, backup.diaperLogs);
    writeJson(STORAGE_KEYS.growthLogs, backup.growthLogs);
    writeJson(STORAGE_KEYS.mealLogs, backup.mealLogs);
    writeJson(STORAGE_KEYS.triedFoods, backup.triedFoods);
    writeJson(STORAGE_KEYS.checklists, backup.checklists);
    writeJson(STORAGE_KEYS.chatMessages, backup.chatMessages);
    writeJson(STORAGE_KEYS.settings, { ...DEFAULT_SETTINGS, ...backup.settings });
    writeJson(
      STORAGE_KEYS.bookmarkedGuides,
      Array.isArray(backup.bookmarkedGuideIds) ? backup.bookmarkedGuideIds : []
    );
    writeJson(STORAGE_KEYS.vaccineRecords, nextVaccines);
  }, []);

  const resetAllData = useCallback(() => {
    clearAllAppData();
    void cancelFeedReminders();
    void cancelVitD3Reminder();
    void cancelVaccineDueReminder();
    void dismissOngoingNursingNotification();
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
      consumeQueuedChatPrompt,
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
      consumeQueuedChatPrompt,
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
