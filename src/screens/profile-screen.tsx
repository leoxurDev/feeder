import * as Clipboard from 'expo-clipboard';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { FeedDonut } from '@/components/dashboard/feed-donut';
import { GrowthSparkline } from '@/components/dashboard/growth-sparkline';
import { TimingDotStrip } from '@/components/dashboard/timing-dot-strip';
import { WeeklyBarChart } from '@/components/dashboard/weekly-bar-chart';
import { AppTourModal } from '@/components/onboarding/app-tour-modal';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ClearableInput } from '@/components/ui/clearable-input';
import { CuteBabyAvatar } from '@/components/ui/cute-baby-avatar';
import { KeyboardScreen } from '@/components/ui/keyboard-screen';
import { SegmentedTabs } from '@/components/ui/segmented-tabs';
import { ToastBanner } from '@/components/ui/toast-banner';
import { VaccineTrackerModal } from '@/components/vaccines/vaccine-tracker-modal';
import { WidgetStudioModal } from '@/components/widgets/app-widgets';
import { RECOMMENDED_GEMINI_MODELS } from '@/constants/ai';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useIsDarkMode, useTheme } from '@/hooks/use-theme';
import { LANGUAGE_OPTIONS } from '@/i18n/translations';
import { exportFeedsCsv, exportJsonBackup, pickAndReadBackupJson } from '@/services/backup';
import { normalizeGeminiModelId, testGeminiConnection } from '@/services/gemini';
import { requestNotificationPermission } from '@/services/notifications';
import {
  clearGeminiApiKey,
  getGeminiApiKey,
  getGeminiKeySource,
  saveGeminiApiKey,
} from '@/services/secrets';
import { CURRENT_SCHEMA_VERSION } from '@/services/storage';
import { useApp, useT } from '@/store/app-context';
import type {
  DietPreference,
  FeedMode,
  RegionPreference,
  ThemeMode,
  VolumeUnit,
} from '@/types/models';
import {
  buildPediatricianSummary,
  buildSmartInsights,
  computeDailySeries,
  computeTodaySummary,
} from '@/utils/analytics';
import {
  getBabyAgeBreakdown,
  isFutureYmd,
  isValidYmd,
  ML_PER_OZ,
  parseStrictNumber,
} from '@/utils/baby-age';

export function ProfileScreenBody() {
  const theme = useTheme();
  const isDark = useIsDarkMode();
  const router = useRouter();
  const params = useLocalSearchParams<{ section?: string }>();
  const t = useT();
  const {
    profile,
    feedLogs,
    diaperLogs,
    growthLogs,
    mealLogs,
    triedFoods,
    checklists,
    chatMessages,
    settings,
    bookmarkedGuideIds,
    vaccineRecords,
    saveProfile,
    updateSettings,
    loadDemoData,
    clearDemoData,
    importBackupData,
    resetAllData,
  } = useApp();

  const [editing, setEditing] = useState(false);
  const [pageTab, setPageTab] = useState<'settings' | 'trends'>(
    params.section === 'trends' ? 'trends' : 'settings'
  );
  const [chartDays, setChartDays] = useState<7 | 14>(7);
  const [chartMetric, setChartMetric] = useState<'feedCount' | 'volumeMl' | 'nursingMins' | 'wetDiapers'>('feedCount');
  const [name, setName] = useState(profile?.name ?? '');
  const [dob, setDob] = useState(profile?.dob ?? '');
  const [birthWeight, setBirthWeight] = useState(String(profile?.birthWeightKg ?? 3.0));
  const [feedMode, setFeedMode] = useState<FeedMode>(profile?.primaryFeedMode ?? 'mixed');
  const [diet, setDiet] = useState<DietPreference>(profile?.dietPreference ?? 'non_veg');
  const [region, setRegion] = useState<RegionPreference>(profile?.regionPreference ?? 'both');
  const [intervalMins, setIntervalMins] = useState(
    profile?.targetFeedIntervalMins ? String(profile.targetFeedIntervalMins) : ''
  );

  // Collapsible calm summary rows (UX5 + M10)
  const [openLanguage, setOpenLanguage] = useState(false);
  const [openAiSetup, setOpenAiSetup] = useState(false);
  const [openReminders, setOpenReminders] = useState(false);
  const [openBackup, setOpenBackup] = useState(false);

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [revealKey, setRevealKey] = useState(false);
  const [keySource, setKeySource] = useState<'user' | 'env' | 'none'>('none');
  const [testingKey, setTestingKey] = useState(false);
  const [customModel, setCustomModel] = useState(settings.geminiModelId);
  const [showTour, setShowTour] = useState(false);
  const [showVaccines, setShowVaccines] = useState(false);
  const [showWidgetStudio, setShowWidgetStudio] = useState(false);
  const [showKeySteps, setShowKeySteps] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusTone, setStatusTone] = useState<'info' | 'warning'>('info');
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const testAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      if (testAbortRef.current) testAbortRef.current.abort();
    };
  }, []);

  useEffect(() => {
    if (params.section === 'trends') {
      setPageTab('trends');
    }
  }, [params.section]);

  useEffect(() => {
    setCustomModel(settings.geminiModelId);
  }, [settings.geminiModelId]);

  useFocusEffect(
    useCallback(() => {
      void getGeminiKeySource().then(setKeySource);
    }, [])
  );

  const showStatus = (msg: string, tone: 'info' | 'warning' = 'info') => {
    if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
    setStatusTone(tone);
    setStatusMsg(msg);
    statusTimerRef.current = setTimeout(() => setStatusMsg(null), tone === 'warning' ? 5000 : 3200);
  };

  const age = profile ? getBabyAgeBreakdown(profile.dob) : null;
  const now = new Date();
  const todaySummary = computeTodaySummary(feedLogs, diaperLogs, profile, now);
  const rawSeries = useMemo(
    () => computeDailySeries(feedLogs, diaperLogs, chartDays, now),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [feedLogs, diaperLogs, chartDays]
  );
  const chartSeries = useMemo(() => {
    if (chartMetric !== 'volumeMl' || settings.volumeUnit !== 'oz') return rawSeries;
    return rawSeries.map((pt) => ({
      ...pt,
      volumeMl: Number((pt.volumeMl / ML_PER_OZ).toFixed(1)),
    }));
  }, [chartMetric, rawSeries, settings.volumeUnit]);

  const insights = buildSmartInsights(todaySummary, feedLogs, diaperLogs, profile, now);
  const latestGrowth = growthLogs[growthLogs.length - 1] ?? null;

  const activeLang = LANGUAGE_OPTIONS.find((l) => l.code === settings.language);
  const hasSavedUserKey = keySource === 'user';
  const keyBadgeLabel =
    keySource === 'user' ? 'Connected' : keySource === 'env' ? 'Env Key' : 'Not set';
  const keyBadgeTone = keySource === 'user' ? 'veg' : keySource === 'env' ? 'info' : 'egg';

  const startEditing = () => {
    setName(profile?.name ?? '');
    setDob(profile?.dob ?? '');
    setBirthWeight(String(profile?.birthWeightKg ?? 3.0));
    setFeedMode(profile?.primaryFeedMode ?? 'mixed');
    setDiet(profile?.dietPreference ?? 'non_veg');
    setRegion(profile?.regionPreference ?? 'both');
    setIntervalMins(profile?.targetFeedIntervalMins ? String(profile.targetFeedIntervalMins) : '');
    setEditing(true);
  };

  const handleSaveProfile = () => {
    const cleanDob = dob.trim();
    if (!name.trim() || !isValidYmd(cleanDob) || isFutureYmd(cleanDob)) {
      showStatus('Please provide a valid name and non-future YYYY-MM-DD birth date.', 'warning');
      return;
    }
    const parsedW = parseStrictNumber(birthWeight);
    if (parsedW === null || parsedW < 0.5 || parsedW > 10) {
      showStatus('Enter a valid birth weight between 0.5 kg and 10.0 kg.', 'warning');
      return;
    }
    let validInterval: number | undefined;
    if (intervalMins.trim()) {
      const parsedInt = parseStrictNumber(intervalMins);
      if (parsedInt === null || !Number.isInteger(parsedInt) || parsedInt < 60 || parsedInt > 480) {
        showStatus('Target gap must be a whole number between 60 and 480 minutes.', 'warning');
        return;
      }
      validInterval = parsedInt;
    }
    saveProfile({
      name: name.trim(),
      dob: cleanDob,
      gender: profile?.gender ?? 'neutral',
      birthWeightKg: parsedW,
      primaryFeedMode: feedMode,
      dietPreference: diet,
      regionPreference: region,
      targetFeedIntervalMins: validInterval,
    });
    setEditing(false);
    showStatus('Baby profile updated!');
  };

  const handleSaveApiKey = async () => {
    if (!apiKeyInput.trim()) {
      showStatus('Paste a Gemini API key from Google AI Studio first.', 'warning');
      return;
    }
    const ok = await saveGeminiApiKey(apiKeyInput.trim());
    if (ok) {
      setApiKeyInput('');
      setKeySource('user');
      showStatus(
        Platform.OS === 'web'
          ? 'Gemini key saved in this browser’s localStorage.'
          : 'Gemini API key saved securely on this device!'
      );
    } else {
      showStatus('Could not store key.', 'warning');
    }
  };

  const confirmRemoveApiKey = () => {
    const doRemove = async () => {
      await clearGeminiApiKey();
      const nextSrc = await getGeminiKeySource();
      setKeySource(nextSrc);
      showStatus('Saved Gemini API key removed.');
    };
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm('Remove saved Gemini API key?')) {
        void doRemove();
      }
      return;
    }
    Alert.alert('Remove Gemini API key?', 'You can paste a new free key anytime.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => void doRemove() },
    ]);
  };

  const handleTestApiKey = async () => {
    const keyToTest = apiKeyInput.trim() || (await getGeminiApiKey());
    if (!keyToTest) {
      showStatus('Paste or save a Gemini API key first.', 'warning');
      return;
    }
    const modelToTest = normalizeGeminiModelId(customModel || settings.geminiModelId);
    if (testAbortRef.current) testAbortRef.current.abort();
    const controller = new AbortController();
    testAbortRef.current = controller;
    setTestingKey(true);
    try {
      await testGeminiConnection(keyToTest, modelToTest, controller.signal);
      if (!controller.signal.aborted) {
        showStatus(`Gemini connected cleanly on ${modelToTest}!`);
      }
    } catch (e) {
      if (!controller.signal.aborted) {
        showStatus(e instanceof Error ? e.message : 'Connection test failed.', 'warning');
      }
    } finally {
      if (testAbortRef.current === controller) {
        testAbortRef.current = null;
        setTestingKey(false);
      }
    }
  };

  const getSummaryText = () =>
    buildPediatricianSummary({
      profile,
      feedLogs,
      diaperLogs,
      growthLogs,
      triedFoods,
      vaccineRecords,
      volumeUnit: settings.volumeUnit,
    });

  const handleShareDoctorSummary = async () => {
    const summaryText = getSummaryText();
    if (Platform.OS !== 'web') {
      try {
        await Share.share({ message: summaryText, title: 'Nourish 7-Day Baby Summary' });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await Clipboard.setStringAsync(summaryText);
      showStatus('7-day pediatrician summary copied — ready for WhatsApp!');
    } catch {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        try {
          await navigator.clipboard.writeText(summaryText);
          showStatus('7-day pediatrician summary copied!');
        } catch {
          showStatus('Could not copy summary. Please grant clipboard permission.');
        }
      } else {
        showStatus('Could not share or copy summary.');
      }
    }
  };

  const handleToggleReminder = async (
    field: 'feedRemindersEnabled' | 'vitD3ReminderEnabled',
    next: boolean
  ) => {
    if (Platform.OS === 'web') {
      updateSettings({ [field]: next });
      showStatus(
        next ? 'Preference saved! Alerts fire on iOS & Android.' : 'Reminder turned off.'
      );
      return;
    }
    if (next) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        showStatus('Notification permission is disabled on this device.');
        return;
      }
    }
    updateSettings({ [field]: next });
    showStatus(next ? 'Local reminder enabled!' : 'Reminder turned off.');
  };

  const handleExportJson = async () => {
    try {
      await exportJsonBackup({
        schemaVersion: CURRENT_SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        appName: 'Nourish',
        profile,
        feedLogs,
        diaperLogs,
        growthLogs,
        mealLogs,
        triedFoods,
        checklists,
        chatMessages,
        settings,
        bookmarkedGuideIds,
        vaccineRecords,
      });
      showStatus('JSON backup ready to share/save!');
    } catch (e) {
      showStatus(e instanceof Error ? e.message : 'Backup export failed.', 'warning');
    }
  };

  const handleExportCsv = async () => {
    try {
      await exportFeedsCsv(feedLogs);
      showStatus('CSV feeding log ready to share!');
    } catch (e) {
      showStatus(e instanceof Error ? e.message : 'CSV export failed.', 'warning');
    }
  };

  const handleImport = async () => {
    const proceedImport = async () => {
      try {
        const backup = await pickAndReadBackupJson();
        if (!backup) return;
        importBackupData(backup);
        showStatus(`Restored ${backup.feedLogs.length} feeds and ${backup.diaperLogs.length} diapers!`);
      } catch (e) {
        showStatus(e instanceof Error ? e.message : 'Could not import that backup file.', 'warning');
      }
    };
    if (Platform.OS === 'web') {
      if (
        typeof window === 'undefined' ||
        window.confirm('Replace ALL current baby logs and settings with a backup file? Any running nursing timer will stop.')
      ) {
        void proceedImport();
      }
      return;
    }
    Alert.alert(
      'Replace current data?',
      'Importing a JSON backup replaces all saved logs, profile, vaccines, and stops any running nursing timer.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Choose Backup', onPress: () => void proceedImport() },
      ]
    );
  };

  const confirmReset = () => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm('Reset ALL local baby logs and return to onboarding?')) {
        resetAllData();
      }
      return;
    }
    Alert.alert(
      'Reset all local data?',
      'Export a JSON backup first if you want to keep your baby logs. This deletes all logs and returns to onboarding.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset Everything', style: 'destructive', onPress: resetAllData },
      ]
    );
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <AppTourModal visible={showTour} onClose={() => setShowTour(false)} />
      <VaccineTrackerModal visible={showVaccines} onClose={() => setShowVaccines(false)} />
      <WidgetStudioModal visible={showWidgetStudio} onClose={() => setShowWidgetStudio(false)} />
      <KeyboardScreen>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[styles.scrollContent, { paddingBottom: BottomTabInset + 56 }]}>
          <View style={styles.inner}>
            <View>
              <ThemedText type="title">
                {pageTab === 'trends' ? 'Trends & Insights' : t.settingsTitle}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {pageTab === 'trends'
                  ? 'Feeding patterns, milk mix & growth charts'
                  : t.settingsSubtitle}
              </ThemedText>
            </View>

            <SegmentedTabs
              items={[
                { id: 'settings', label: 'Settings', icon: 'settings' },
                { id: 'trends', label: 'Trends', icon: 'chart' },
              ]}
              selectedId={pageTab}
              onSelect={setPageTab}
            />

            {pageTab === 'trends' ? (
              <View style={{ gap: Spacing.three }}>
                {insights.slice(0, 3).map((ins) => (
                  <Card
                    key={ins.id}
                    tone={ins.tone === 'good' ? 'vegSoft' : ins.tone === 'gentle' ? 'eggSoft' : 'infoSoft'}
                    style={styles.insightRow}>
                    <AppIcon
                      name={ins.tone === 'good' ? 'checkCircle' : ins.tone === 'gentle' ? 'warning' : 'info'}
                      size={19}
                      color={ins.tone === 'good' ? theme.vegText : ins.tone === 'gentle' ? theme.eggText : theme.infoText}
                    />
                    <View style={{ flex: 1, gap: 2 }}>
                      <ThemedText type="smallBold">{ins.title}</ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        {ins.body}
                      </ThemedText>
                    </View>
                  </Card>
                ))}

                <Card style={styles.card}>
                  <View style={styles.rowBetween}>
                    <ThemedText type="headline">{t.feedingTrend}</ThemedText>
                    <View style={styles.chipRow}>
                      <Chip label="7d" selected={chartDays === 7} onPress={() => setChartDays(7)} />
                      <Chip label="14d" selected={chartDays === 14} onPress={() => setChartDays(14)} />
                    </View>
                  </View>
                  <View style={styles.chipRow}>
                    <Chip label="Feeds" selected={chartMetric === 'feedCount'} onPress={() => setChartMetric('feedCount')} />
                    <Chip label={`Volume (${settings.volumeUnit})`} selected={chartMetric === 'volumeMl'} onPress={() => setChartMetric('volumeMl')} />
                    <Chip label="Nursing" selected={chartMetric === 'nursingMins'} onPress={() => setChartMetric('nursingMins')} />
                    <Chip label="Diapers" selected={chartMetric === 'wetDiapers'} onPress={() => setChartMetric('wetDiapers')} tone="info" />
                  </View>
                  <WeeklyBarChart
                    data={chartSeries}
                    metric={chartMetric}
                    unitLabel={
                      chartMetric === 'volumeMl'
                        ? settings.volumeUnit
                        : chartMetric === 'nursingMins'
                          ? 'min'
                          : chartMetric === 'wetDiapers'
                            ? 'diapers'
                            : 'feeds'
                    }
                  />
                </Card>

                <Card style={styles.card}>
                  <ThemedText type="headline">{t.todayRhythm}</ThemedText>
                  <TimingDotStrip points={todaySummary.todayHours} />
                </Card>

                <Card style={styles.card}>
                  <ThemedText type="headline">{t.feedMixToday}</ThemedText>
                  <FeedDonut
                    breast={todaySummary.typeCounts.breast}
                    expressed={todaySummary.typeCounts.expressed}
                    formula={todaySummary.typeCounts.formula}
                  />
                </Card>

                <Card style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View>
                      <ThemedText type="headline">{t.growthSnapshot}</ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        {latestGrowth ? `${latestGrowth.weightKg.toFixed(2)} kg` : 'Tap Open to log weight'}
                      </ThemedText>
                    </View>
                    <Button title="Open" variant="secondary" size="sm" onPress={() => router.push('/growth')} />
                  </View>
                  <GrowthSparkline entries={growthLogs.slice(-6)} height={110} />
                </Card>
              </View>
            ) : (
              <>
                {/* 1. Baby Profile FIRST (UX5) */}
                <Card style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.profileHead}>
                      <CuteBabyAvatar size={54} />
                      <View style={{ gap: 2, flex: 1 }}>
                        <ThemedText type="section">{profile?.name ?? 'Baby'}</ThemedText>
                        <ThemedText type="caption" themeColor="textSecondary">
                          {age?.label ?? '--'} · Born {profile?.dob ?? '--'}
                        </ThemedText>
                      </View>
                    </View>
                    {!editing ? (
                      <Button title="Edit" variant="secondary" size="sm" icon="edit" onPress={startEditing} />
                    ) : null}
                  </View>

                  {!editing ? (
                    <View style={styles.badgeRow}>
                      <Badge
                        label={`Feed: ${
                          profile?.primaryFeedMode === 'breast'
                            ? 'Breast'
                            : profile?.primaryFeedMode === 'expressed'
                              ? 'Expressed'
                              : profile?.primaryFeedMode === 'formula'
                                ? 'Formula'
                                : 'Mixed'
                        }`}
                        tone="primary"
                      />
                      <Badge
                        label={`Diet: ${profile?.dietPreference === 'veg' ? t.dietVeg : profile?.dietPreference === 'eggetarian' ? t.dietEgg : t.dietCombined}`}
                        tone={profile?.dietPreference === 'veg' ? 'veg' : profile?.dietPreference === 'eggetarian' ? 'egg' : 'nonVeg'}
                      />
                      <Badge
                        label={
                          profile?.regionPreference === 'south_india'
                            ? t.regionSouth
                            : profile?.regionPreference === 'north_india'
                              ? t.regionNorth
                              : t.regionBoth
                        }
                        tone="info"
                      />
                      <Badge label={`Birth: ${profile?.birthWeightKg ?? 3} kg`} tone="neutral" />
                    </View>
                  ) : (
                    <View style={styles.form}>
                      <ThemedText type="smallBold">Name</ThemedText>
                      <ClearableInput value={name} onChangeText={setName} placeholder="Baby name" />
                      <ThemedText type="smallBold">DOB (YYYY-MM-DD)</ThemedText>
                      <ClearableInput value={dob} onChangeText={setDob} placeholder="YYYY-MM-DD" />
                      <View style={styles.twoCol}>
                        <View style={{ flex: 1, gap: 4 }}>
                          <ThemedText type="smallBold">Birth wt (kg)</ThemedText>
                          <ClearableInput value={birthWeight} onChangeText={setBirthWeight} keyboardType="decimal-pad" />
                        </View>
                        <View style={{ flex: 1, gap: 4 }}>
                          <ThemedText type="smallBold">Target gap (min)</ThemedText>
                          <ClearableInput
                            value={intervalMins}
                            onChangeText={setIntervalMins}
                            placeholder="Auto"
                            keyboardType="number-pad"
                          />
                        </View>
                      </View>
                      <ThemedText type="smallBold">{t.regionTitle}</ThemedText>
                      <View style={styles.chipRow}>
                        <Chip label={t.regionSouth} selected={region === 'south_india'} onPress={() => setRegion('south_india')} tone="veg" />
                        <Chip label={t.regionNorth} selected={region === 'north_india'} onPress={() => setRegion('north_india')} tone="egg" />
                        <Chip label={t.regionBoth} selected={region === 'both'} onPress={() => setRegion('both')} />
                      </View>
                      <ThemedText type="smallBold">{t.dietTitle}</ThemedText>
                      <View style={styles.chipRow}>
                        <Chip label={t.dietVeg} selected={diet === 'veg'} onPress={() => setDiet('veg')} tone="veg" />
                        <Chip label={t.dietEgg} selected={diet === 'eggetarian'} onPress={() => setDiet('eggetarian')} tone="egg" />
                        <Chip label={t.dietCombined} selected={diet === 'non_veg'} onPress={() => setDiet('non_veg')} tone="nonVeg" />
                      </View>
                      <ThemedText type="smallBold">Primary Milk Mode</ThemedText>
                      <View style={styles.chipRow}>
                        <Chip label="Breast" selected={feedMode === 'breast'} onPress={() => setFeedMode('breast')} />
                        <Chip label="Mixed" selected={feedMode === 'mixed'} onPress={() => setFeedMode('mixed')} />
                        <Chip label="Expressed" selected={feedMode === 'expressed'} onPress={() => setFeedMode('expressed')} />
                        <Chip label="Formula" selected={feedMode === 'formula'} onPress={() => setFeedMode('formula')} />
                      </View>
                      <View style={styles.twoCol}>
                        <Button title="Cancel" variant="secondary" onPress={() => setEditing(false)} style={{ flex: 1 }} />
                        <Button title="Save Changes" onPress={handleSaveProfile} style={{ flex: 1 }} />
                      </View>
                    </View>
                  )}
                </Card>

                {/* Promoted Pediatrician Summary Share Card (M10) */}
                <Button
                  title="Share 7-Day Pediatrician Summary"
                  icon="share"
                  variant="veg"
                  onPress={() => void handleShareDoctorSummary()}
                />

                {/* Quick Shortcuts to Growth & History */}
                <View style={styles.twoCol}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push('/growth')}
                    style={[styles.tile, { backgroundColor: theme.vegSoft }]}>
                    <AppIcon name="scale" size={20} color={theme.vegText} />
                    <ThemedText type="smallBold" style={{ color: theme.vegText }}>
                      Growth Tracker
                    </ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {growthLogs.length} entries
                    </ThemedText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push('/history')}
                    style={[styles.tile, { backgroundColor: theme.infoSoft }]}>
                    <AppIcon name="calendar" size={20} color={theme.infoText} />
                    <ThemedText type="smallBold" style={{ color: theme.infoText }}>
                      Feed History
                    </ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {feedLogs.length} feeds · {diaperLogs.length} diapers
                    </ThemedText>
                  </Pressable>
                </View>

                {/* Features & Appearance */}
                <Card style={styles.card}>
                  <ThemedText type="section">Comfort, Features & Guide</ThemedText>
                  <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                      <ThemedText type="smallBold">Track Diaper Changes</ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        Show wet & dirty counters on Home & Log
                      </ThemedText>
                    </View>
                    <Switch
                      value={settings.diaperTrackingEnabled !== false}
                      onValueChange={(v) => {
                        updateSettings({ diaperTrackingEnabled: v });
                        showStatus(v ? 'Diaper logs enabled!' : 'Diaper logs hidden.');
                      }}
                      trackColor={{ false: theme.backgroundSelected, true: theme.info }}
                      thumbColor={isDark ? (settings.diaperTrackingEnabled !== false ? theme.onTint : theme.text) : '#FFFFFF'}
                    />
                  </View>
                  <View style={styles.switchRow}>
                    <View style={{ flex: 1 }}>
                      <ThemedText type="smallBold">Track Vaccines (India · IAP)</ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        Due dates & shot log ({Object.keys(vaccineRecords).length} logged)
                      </ThemedText>
                    </View>
                    <Switch
                      value={settings.vaccineTrackingEnabled !== false}
                      onValueChange={(v) => {
                        updateSettings({ vaccineTrackingEnabled: v });
                        showStatus(v ? 'Vaccine logs enabled!' : 'Vaccine logs hidden.');
                      }}
                      trackColor={{ false: theme.backgroundSelected, true: theme.primary }}
                      thumbColor={isDark ? (settings.vaccineTrackingEnabled !== false ? theme.onTint : theme.text) : '#FFFFFF'}
                    />
                  </View>
                  <View style={styles.twoCol}>
                    <Button title="Vaccine Log" variant="secondary" icon="shield" size="sm" onPress={() => setShowVaccines(true)} style={{ flex: 1 }} />
                    <Button title="Widgets (S/M/L)" variant="secondary" icon="chart" size="sm" onPress={() => setShowWidgetStudio(true)} style={{ flex: 1 }} />
                  </View>
                  <View style={styles.twoCol}>
                    <Button title="Replay Tour" variant="secondary" icon="sparkles" size="sm" onPress={() => setShowTour(true)} style={{ flex: 1 }} />
                    <Button title="Diaper Guide" variant="secondary" icon="book" size="sm" onPress={() => router.push('/guide/how-to-change-diaper')} style={{ flex: 1 }} />
                  </View>
                  <View style={styles.chipRow}>
                    {(['system', 'day', 'night'] as ThemeMode[]).map((m) => (
                      <Chip
                        key={m}
                        label={m === 'system' ? 'Auto' : m === 'day' ? 'Day Cream' : '3 AM Night'}
                        icon={m === 'night' ? 'moon' : m === 'day' ? 'sun' : 'settings'}
                        selected={settings.themeMode === m}
                        onPress={() => updateSettings({ themeMode: m })}
                      />
                    ))}
                  </View>
                  <View style={styles.chipRow}>
                    {(['ml', 'oz'] as VolumeUnit[]).map((u) => (
                      <Chip
                        key={u}
                        label={u === 'ml' ? 'Milliliters (ml)' : 'Ounces (oz)'}
                        selected={settings.volumeUnit === u}
                        onPress={() => updateSettings({ volumeUnit: u })}
                      />
                    ))}
                  </View>
                </Card>

                {/* Collapsible: Language */}
                <Card style={styles.card}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: openLanguage }}
                    onPress={() => setOpenLanguage((v) => !v)}
                    style={styles.collapseHeader}>
                    <AppIcon name="globe" size={18} color={theme.primaryText} />
                    <View style={{ flex: 1 }}>
                      <ThemedText type="smallBold">{t.languageTitle}</ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        {activeLang ? `${activeLang.nativeLabel} · ${activeLang.englishLabel}` : 'English'}
                      </ThemedText>
                    </View>
                    <AppIcon name={openLanguage ? 'chevronUp' : 'chevronDown'} size={16} color={theme.textMuted} />
                  </Pressable>
                  {openLanguage ? (
                    <View style={{ gap: Spacing.two }}>
                      <ThemedText type="caption" themeColor="textSecondary">
                        {t.languageSub}
                      </ThemedText>
                      <View style={styles.chipRow}>
                        {LANGUAGE_OPTIONS.map((lang) => (
                          <Chip
                            key={lang.code}
                            label={lang.code === 'en' ? 'English' : `${lang.nativeLabel} · ${lang.englishLabel}`}
                            selected={settings.language === lang.code}
                            onPress={() => {
                              updateSettings({ language: lang.code });
                              showStatus(`Language changed to ${lang.englishLabel}`);
                            }}
                            tone={lang.code === 'ta' ? 'veg' : 'primary'}
                          />
                        ))}
                      </View>
                      {settings.language !== 'en' && settings.language !== 'ta' ? (
                        <ThemedText type="caption" themeColor="textMuted">
                          Core tabs, tour & AI replies use this language. Some detailed recipes remain in English for now.
                        </ThemedText>
                      ) : null}
                    </View>
                  ) : null}
                </Card>

                {/* Collapsible: Local Reminders */}
                <Card style={styles.card}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: openReminders }}
                    onPress={() => setOpenReminders((v) => !v)}
                    style={styles.collapseHeader}>
                    <AppIcon name="bell" size={18} color={theme.vegText} />
                    <View style={{ flex: 1 }}>
                      <ThemedText type="smallBold">Gentle Local Reminders</ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        Feed: {settings.feedRemindersEnabled ? 'On' : 'Off'} · D3: {settings.vitD3ReminderEnabled ? 'On' : 'Off'}
                      </ThemedText>
                    </View>
                    <AppIcon name={openReminders ? 'chevronUp' : 'chevronDown'} size={16} color={theme.textMuted} />
                  </Pressable>
                  {openReminders ? (
                    <View style={{ gap: Spacing.three }}>
                      <View style={styles.switchRow}>
                        <View style={{ flex: 1 }}>
                          <ThemedText type="smallBold">Next-feed cue reminder</ThemedText>
                          <ThemedText type="caption" themeColor="textSecondary">
                            Reschedules automatically after each feed
                          </ThemedText>
                        </View>
                        <Switch
                          value={settings.feedRemindersEnabled}
                          onValueChange={(v) => void handleToggleReminder('feedRemindersEnabled', v)}
                          trackColor={{ false: theme.backgroundSelected, true: theme.primary }}
                          thumbColor={isDark ? (settings.feedRemindersEnabled ? theme.onTint : theme.text) : '#FFFFFF'}
                        />
                      </View>
                      <View style={styles.switchRow}>
                        <View style={{ flex: 1 }}>
                          <ThemedText type="smallBold">Daily Vitamin D3 reminder</ThemedText>
                          <ThemedText type="caption" themeColor="textSecondary">
                            Every day at {String(settings.vitD3ReminderHour).padStart(2, '0')}:{String(settings.vitD3ReminderMinute).padStart(2, '0')}
                          </ThemedText>
                        </View>
                        <Switch
                          value={settings.vitD3ReminderEnabled}
                          onValueChange={(v) => void handleToggleReminder('vitD3ReminderEnabled', v)}
                          trackColor={{ false: theme.backgroundSelected, true: theme.veg }}
                          thumbColor={isDark ? (settings.vitD3ReminderEnabled ? theme.onTint : theme.text) : '#FFFFFF'}
                        />
                      </View>
                      <View style={styles.chipRow}>
                        {[8, 9, 10, 18, 20].map((hr) => (
                          <Chip
                            key={hr}
                            label={hr < 12 ? `${hr} AM` : hr === 12 ? '12 PM' : `${hr - 12} PM`}
                            selected={settings.vitD3ReminderHour === hr}
                            onPress={() => updateSettings({ vitD3ReminderHour: hr, vitD3ReminderMinute: 0 })}
                            tone="veg"
                          />
                        ))}
                      </View>
                      {settings.language !== 'en' && settings.language !== 'ta' ? (
                        <ThemedText type="caption" themeColor="textMuted">
                          Core tabs, tour & AI replies use this language. Some detailed recipes remain in English for now.
                        </ThemedText>
                      ) : null}
                    </View>
                  ) : null}
                </Card>

                {/* Collapsible: Advanced AI Setup (Gemini Key) */}
                <Card style={styles.card}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: openAiSetup }}
                    onPress={() => setOpenAiSetup((v) => !v)}
                    style={styles.collapseHeader}>
                    <AppIcon name="key" size={18} color={theme.lavenderText} />
                    <View style={{ flex: 1 }}>
                      <ThemedText type="smallBold">Advanced AI Setup</ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        {settings.geminiModelId}
                      </ThemedText>
                    </View>
                    <Badge label={keyBadgeLabel} tone={keyBadgeTone} />
                    <AppIcon name={openAiSetup ? 'chevronUp' : 'chevronDown'} size={16} color={theme.textMuted} />
                  </Pressable>
                  {openAiSetup ? (
                    <View style={{ gap: Spacing.two + 2 }}>
                      <ThemedText type="caption" themeColor="textSecondary">
                        {Platform.OS === 'web'
                          ? 'Web note: Stored in browser localStorage (not hardware-encrypted like iOS/Android SecureStore). Free-tier Gemini API requests may be reviewed by Google under their free-tier policy — baby’s name is never sent.'
                          : 'Stored encrypted in device SecureStore. Baby’s name is never sent. Free-tier Gemini requests follow Google AI Studio’s free-tier data policy.'}
                      </ThemedText>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ expanded: showKeySteps }}
                        onPress={() => setShowKeySteps((v) => !v)}
                        style={[styles.keyHelpToggle, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
                        <AppIcon name="info" size={15} color={theme.infoText} />
                        <ThemedText type="caption" style={{ flex: 1, fontWeight: '600', color: theme.infoText }}>
                          {showKeySteps ? 'Hide 3-step setup guide' : 'How to get a free Gemini API key'}
                        </ThemedText>
                        <AppIcon name={showKeySteps ? 'chevronUp' : 'chevronDown'} size={15} color={theme.infoText} />
                      </Pressable>
                      {showKeySteps ? (
                        <View style={[styles.keyStepsBox, { backgroundColor: theme.infoSoft }]}>
                          <Pressable
                            accessibilityRole="link"
                            hitSlop={8}
                            style={{ paddingVertical: 8 }}
                            onPress={() => void Linking.openURL('https://aistudio.google.com/apikey')}>
                            <ThemedText type="caption" style={{ color: theme.infoText, textDecorationLine: 'underline', fontWeight: '700' }}>
                              1. Open aistudio.google.com/apikey ↗
                            </ThemedText>
                          </Pressable>
                          <ThemedText type="caption">2. Tap “Create API key” and copy it.</ThemedText>
                          <ThemedText type="caption">3. Paste below, tap Save Key, then Test Key.</ThemedText>
                        </View>
                      ) : null}

                      <View style={styles.keyInputRow}>
                        <ClearableInput
                          value={apiKeyInput}
                          onChangeText={setApiKeyInput}
                          leadingIcon="key"
                          placeholder={hasSavedUserKey ? 'Paste new key to replace' : 'AIza... (free Gemini key)'}
                          secureTextEntry={!revealKey}
                          autoCapitalize="none"
                          autoCorrect={false}
                          containerStyle={{ flex: 1 }}
                        />
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={revealKey ? 'Hide key' : 'Show key'}
                          hitSlop={6}
                          onPress={() => setRevealKey((r) => !r)}
                          style={[styles.eyeBtn, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
                          <ThemedText type="caption" style={{ color: theme.textSecondary, fontWeight: '700' }}>
                            {revealKey ? 'Hide' : 'Show'}
                          </ThemedText>
                        </Pressable>
                      </View>
                      <View style={styles.twoCol}>
                        <Button title="Save Key" icon="check" size="sm" onPress={() => void handleSaveApiKey()} style={{ flex: 1 }} />
                        <Button title="Test Key" variant="secondary" icon="sparkles" size="sm" loading={testingKey} onPress={() => void handleTestApiKey()} style={{ flex: 1 }} />
                      </View>
                      {hasSavedUserKey ? (
                        <Button title="Remove Saved Key" variant="danger" size="sm" icon="trash" onPress={confirmRemoveApiKey} />
                      ) : null}

                      <ThemedText type="smallBold" style={{ marginTop: 4 }}>
                        Free-Tier Model ID
                      </ThemedText>
                      <View style={styles.chipRow}>
                        {RECOMMENDED_GEMINI_MODELS.map((m) => (
                          <Chip
                            key={m.id}
                            label={m.id}
                            selected={settings.geminiModelId === m.id}
                            onPress={() => {
                              setCustomModel(m.id);
                              updateSettings({ geminiModelId: m.id });
                            }}
                          />
                        ))}
                      </View>
                      <View style={styles.twoCol}>
                        <ClearableInput
                          value={customModel}
                          onChangeText={setCustomModel}
                          placeholder="Custom model id"
                          autoCapitalize="none"
                          containerStyle={{ flex: 1 }}
                        />
                        <Button
                          title="Apply"
                          variant="secondary"
                          size="sm"
                          onPress={() => {
                            const cleaned = normalizeGeminiModelId(customModel);
                            if (cleaned && /^[a-zA-Z0-9._-]+$/.test(cleaned)) {
                              setCustomModel(cleaned);
                              updateSettings({ geminiModelId: cleaned });
                              showStatus(`Active model set to ${cleaned}`);
                            } else {
                              showStatus('Use only letters, numbers, dots, hyphens, or underscores in model ID.');
                            }
                          }}
                        />
                      </View>
                    </View>
                  ) : null}
                </Card>

                {/* Collapsible: Backup & Export */}
                <Card style={styles.card}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: openBackup }}
                    onPress={() => setOpenBackup((v) => !v)}
                    style={styles.collapseHeader}>
                    <AppIcon name="download" size={18} color={theme.infoText} />
                    <View style={{ flex: 1 }}>
                      <ThemedText type="smallBold">Backup, Export & Demo Data</ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        100% local · JSON, CSV & reset options
                      </ThemedText>
                    </View>
                    <AppIcon name={openBackup ? 'chevronUp' : 'chevronDown'} size={16} color={theme.textMuted} />
                  </Pressable>
                  {openBackup ? (
                    <View style={{ gap: Spacing.two + 2 }}>
                      <ThemedText type="caption" themeColor="textSecondary">
                        All logs stay inside this phone. JSON saves or restores everything; CSV exports milk feeds for spreadsheets.
                      </ThemedText>
                      <View style={styles.twoCol}>
                        <Button title="Export JSON" icon="upload" variant="secondary" size="sm" onPress={() => void handleExportJson()} style={{ flex: 1 }} />
                        <Button title="Export CSV" icon="share" variant="secondary" size="sm" onPress={() => void handleExportCsv()} style={{ flex: 1 }} />
                      </View>
                      <Button title="Import JSON Backup" icon="download" variant="secondary" size="sm" onPress={() => void handleImport()} />
                      <View style={styles.twoCol}>
                        {settings.isDemoDataLoaded ? (
                          <Button title="Clear Demo Data" variant="danger" size="sm" onPress={() => { clearDemoData(); showStatus('Demo logs cleared.'); }} style={{ flex: 1 }} />
                        ) : (
                          <Button title="Load 7d Demo Data" variant="secondary" size="sm" onPress={() => { loadDemoData(); showStatus('7 days of sample data loaded!'); }} style={{ flex: 1 }} />
                        )}
                        <Button title="Reset All" variant="danger" size="sm" icon="trash" onPress={confirmReset} style={{ flex: 1 }} />
                      </View>
                    </View>
                  ) : null}
                </Card>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardScreen>
      <ToastBanner message={statusMsg} tone={statusTone} onDismiss={() => setStatusMsg(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { padding: Spacing.four, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three + 2 },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  card: { gap: Spacing.three },
  collapseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 44,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  profileHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flex: 1 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  form: { gap: Spacing.two },
  twoCol: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tile: {
    flex: 1,
    borderRadius: Radius.tile,
    borderCurve: 'continuous',
    padding: Spacing.four,
    gap: 4,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  keyHelpToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    minHeight: 42,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  keyStepsBox: {
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    padding: Spacing.three,
    gap: 6,
  },
  keyInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  eyeBtn: {
    height: 46,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.input,
    borderCurve: 'continuous',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
