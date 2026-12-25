import * as Clipboard from 'expo-clipboard';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { AppTourModal } from '@/components/onboarding/app-tour-modal';
import { VaccineTrackerModal } from '@/components/vaccines/vaccine-tracker-modal';
import { WidgetStudioModal } from '@/components/widgets/app-widgets';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ClearableInput } from '@/components/ui/clearable-input';
import { KeyboardScreen } from '@/components/ui/keyboard-screen';
import { ToastBanner } from '@/components/ui/toast-banner';
import { RECOMMENDED_GEMINI_MODELS } from '@/constants/ai';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { LANGUAGE_OPTIONS } from '@/i18n/translations';
import { exportFeedsCsv, exportJsonBackup, pickAndReadBackupJson } from '@/services/backup';
import { testGeminiConnection } from '@/services/gemini';
import { requestNotificationPermission } from '@/services/notifications';
import { clearGeminiApiKey, getGeminiApiKey, hasStoredUserKey, saveGeminiApiKey } from '@/services/secrets';
import { CURRENT_SCHEMA_VERSION } from '@/services/storage';
import { useApp, useT } from '@/store/app-context';
import type { DietPreference, FeedMode, RegionPreference, ThemeMode, VolumeUnit } from '@/types/models';
import { buildPediatricianSummary } from '@/utils/analytics';
import { getBabyAgeBreakdown } from '@/utils/baby-age';

export function ProfileScreenBody() {
  const theme = useTheme();
  const router = useRouter();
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
  const [name, setName] = useState(profile?.name ?? '');
  const [dob, setDob] = useState(profile?.dob ?? '');
  const [birthWeight, setBirthWeight] = useState(String(profile?.birthWeightKg ?? 3.0));
  const [feedMode, setFeedMode] = useState<FeedMode>(profile?.primaryFeedMode ?? 'mixed');
  const [diet, setDiet] = useState<DietPreference>(profile?.dietPreference ?? 'non_veg');
  const [region, setRegion] = useState<RegionPreference>(profile?.regionPreference ?? 'both');
  const [intervalMins, setIntervalMins] = useState(
    profile?.targetFeedIntervalMins ? String(profile.targetFeedIntervalMins) : ''
  );

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [customModel, setCustomModel] = useState(settings.geminiModelId);
  const [showTour, setShowTour] = useState(false);
  const [showVaccines, setShowVaccines] = useState(false);
  const [showWidgetStudio, setShowWidgetStudio] = useState(false);
  const [showKeySteps, setShowKeySteps] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      void hasStoredUserKey().then(setHasKey);
    }, [])
  );

  const showStatus = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3200);
  };

  const age = profile ? getBabyAgeBreakdown(profile.dob) : null;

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
    if (!name.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(dob.trim())) {
      showStatus('Please provide a valid name and YYYY-MM-DD birth date.');
      return;
    }
    const parsedW = Number.parseFloat(birthWeight);
    const parsedInt = Number.parseInt(intervalMins, 10);
    saveProfile({
      name: name.trim(),
      dob: dob.trim(),
      gender: profile?.gender ?? 'neutral',
      birthWeightKg: Number.isFinite(parsedW) && parsedW > 0.5 ? parsedW : 3.0,
      primaryFeedMode: feedMode,
      dietPreference: diet,
      regionPreference: region,
      targetFeedIntervalMins:
        Number.isFinite(parsedInt) && parsedInt >= 60 && parsedInt <= 480 ? parsedInt : undefined,
    });
    setEditing(false);
    showStatus('Baby profile updated!');
  };

  const handleSaveApiKey = async () => {
    if (!apiKeyInput.trim()) {
      showStatus('Paste a Gemini API key from Google AI Studio first.');
      return;
    }
    const ok = await saveGeminiApiKey(apiKeyInput.trim());
    if (ok) {
      setApiKeyInput('');
      setHasKey(true);
      showStatus('Gemini API key saved securely on this device!');
    } else {
      showStatus('Could not store key securely.');
    }
  };

  const handleRemoveApiKey = async () => {
    await clearGeminiApiKey();
    setHasKey(false);
    showStatus('Gemini API key removed.');
  };

  const handleTestApiKey = async () => {
    const keyToTest = apiKeyInput.trim() || (await getGeminiApiKey());
    if (!keyToTest) {
      showStatus('Paste or save a Gemini API key first.');
      return;
    }
    setTestingKey(true);
    try {
      await testGeminiConnection(keyToTest, settings.geminiModelId);
      showStatus(`Gemini connected cleanly on ${settings.geminiModelId}!`);
    } catch (e) {
      showStatus(e instanceof Error ? e.message : 'Connection test failed.');
    } finally {
      setTestingKey(false);
    }
  };

  const handleCopyDoctorSummary = async () => {
    const summaryText = buildPediatricianSummary({
      profile,
      feedLogs,
      diaperLogs,
      growthLogs,
      triedFoods,
    });
    try {
      await Clipboard.setStringAsync(summaryText);
      showStatus('7-day pediatrician summary copied — ready to paste!');
    } catch {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(summaryText);
        showStatus('7-day pediatrician summary copied — ready to paste!');
      } else {
        showStatus('Could not access clipboard on this device.');
      }
    }
  };

  const handleToggleReminder = async (field: 'feedRemindersEnabled' | 'vitD3ReminderEnabled', next: boolean) => {
    if (Platform.OS === 'web') {
      updateSettings({ [field]: next });
      showStatus(
        next
          ? 'Preference saved! Scheduled push alerts run on iOS & Android (Expo Go).'
          : 'Reminder turned off.'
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
      showStatus(e instanceof Error ? e.message : 'Backup export failed.');
    }
  };

  const handleExportCsv = async () => {
    try {
      await exportFeedsCsv(feedLogs);
      showStatus('CSV feeding log ready to share with your pediatrician!');
    } catch (e) {
      showStatus(e instanceof Error ? e.message : 'CSV export failed.');
    }
  };

  const handleImport = async () => {
    try {
      const backup = await pickAndReadBackupJson();
      if (!backup) return;
      importBackupData(backup);
      showStatus(`Restored ${backup.feedLogs.length} feeds and ${backup.diaperLogs.length} diapers!`);
    } catch (e) {
      showStatus(e instanceof Error ? e.message : 'Could not import that backup file.');
    }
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
            <ThemedText type="title">{t.settingsTitle}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t.settingsSubtitle}
            </ThemedText>
          </View>

          {/* Language Selector */}
          <Card style={styles.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <AppIcon name="globe" size={19} color={theme.primary} />
              <ThemedText type="section">{t.languageTitle}</ThemedText>
            </View>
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
          </Card>

          {/* Profile Card */}
          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.profileHead}>
                <View style={[styles.avatar, { backgroundColor: theme.primarySoft }]}>
                  <AppIcon name="baby" size={26} color={theme.primary} />
                </View>
                <View style={{ gap: 2 }}>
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
                <Badge label={`Feed: ${profile?.primaryFeedMode ?? 'mixed'}`} tone="primary" />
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

          {/* Shortcuts to Growth & History */}
          <View style={styles.twoCol}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/growth')}
              style={[styles.tile, { backgroundColor: theme.vegSoft }]}>
              <AppIcon name="scale" size={20} color={theme.veg} />
              <ThemedText type="smallBold" style={{ color: theme.veg }}>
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
              <AppIcon name="calendar" size={20} color={theme.info} />
              <ThemedText type="smallBold" style={{ color: theme.info }}>
                Feed History
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {feedLogs.length} feeds · {diaperLogs.length} diapers
              </ThemedText>
            </Pressable>
          </View>

          {/* Appearance, Diaper Option & Guided Tour */}
          <Card style={styles.card}>
            <ThemedText type="section">Comfort, Features & Guide</ThemedText>
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <ThemedText type="smallBold">Track Diaper Changes</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  Show wet (pee) and dirty (poop) counters on Home & Log screens
                </ThemedText>
              </View>
              <Switch
                value={settings.diaperTrackingEnabled !== false}
                onValueChange={(v) => {
                  updateSettings({ diaperTrackingEnabled: v });
                  showStatus(v ? 'Diaper logs enabled!' : 'Diaper logs hidden.');
                }}
                trackColor={{ true: theme.info }}
              />
            </View>
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <ThemedText type="smallBold">Track Vaccines (India · IAP)</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  High-priority due dates & immunization records ({Object.keys(vaccineRecords).length} logged)
                </ThemedText>
              </View>
              <Switch
                value={settings.vaccineTrackingEnabled !== false}
                onValueChange={(v) => {
                  updateSettings({ vaccineTrackingEnabled: v });
                  showStatus(v ? 'Vaccine logs enabled!' : 'Vaccine logs hidden.');
                }}
                trackColor={{ true: theme.primary }}
              />
            </View>
            <View style={styles.twoCol}>
              <Button
                title="Vaccine Log"
                variant="secondary"
                icon="shield"
                size="sm"
                onPress={() => setShowVaccines(true)}
                style={{ flex: 1 }}
              />
              <Button
                title="Widgets (S/M/L)"
                variant="secondary"
                icon="chart"
                size="sm"
                onPress={() => setShowWidgetStudio(true)}
                style={{ flex: 1 }}
              />
            </View>
            <View style={styles.twoCol}>
              <Button
                title="Replay App Tour"
                variant="secondary"
                icon="sparkles"
                size="sm"
                onPress={() => setShowTour(true)}
                style={{ flex: 1 }}
              />
              <Button
                title="Diaper Guide"
                variant="secondary"
                icon="book"
                size="sm"
                onPress={() => router.push('/guide/how-to-change-diaper')}
                style={{ flex: 1 }}
              />
            </View>
            <ThemedText type="caption" themeColor="textSecondary">
              Switch to 3 AM Night Mode for soft low-glare feeding logs.
            </ThemedText>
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

          {/* Gemini Free-Tier AI Settings */}
          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AppIcon name="key" size={19} color={theme.primary} />
                <ThemedText type="section">Gemini AI Helper Key</ThemedText>
              </View>
              <Badge label={hasKey ? 'Connected' : 'Not set'} tone={hasKey ? 'veg' : 'egg'} />
            </View>
            <ThemedText type="caption" themeColor="textSecondary">
              Stored encrypted on-device and never includes your baby’s name. Free tier keys can be created in under 1 minute.
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowKeySteps((v) => !v)}
              style={[styles.keyHelpToggle, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              <AppIcon name="info" size={15} color={theme.info} />
              <ThemedText type="caption" style={{ flex: 1, fontWeight: '600', color: theme.info }}>
                {showKeySteps ? 'Hide 3-step setup guide' : 'How to get a free Gemini API key (3 steps)'}
              </ThemedText>
              <AppIcon name={showKeySteps ? 'close' : 'chevronRight'} size={15} color={theme.info} />
            </Pressable>
            {showKeySteps ? (
              <View style={[styles.keyStepsBox, { backgroundColor: theme.infoSoft }]}>
                <ThemedText type="caption">1. Visit aistudio.google.com and sign in with Google.</ThemedText>
                <ThemedText type="caption">2. Tap “Get API key” → “Create API key” and copy it.</ThemedText>
                <ThemedText type="caption">3. Paste the key below, tap Save Key, then tap Test Key.</ThemedText>
              </View>
            ) : null}

            <ClearableInput
              value={apiKeyInput}
              onChangeText={setApiKeyInput}
              leadingIcon="key"
              placeholder={hasKey ? 'Paste new key to replace saved key' : 'AIza... (paste free Gemini key)'}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.twoCol}>
              <Button title="Save Key" icon="check" size="sm" onPress={() => void handleSaveApiKey()} style={{ flex: 1 }} />
              <Button title="Test Key" variant="secondary" icon="sparkles" size="sm" loading={testingKey} onPress={() => void handleTestApiKey()} style={{ flex: 1 }} />
            </View>
            {hasKey ? (
              <Button title="Remove Saved Key" variant="danger" size="sm" icon="trash" onPress={() => void handleRemoveApiKey()} />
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
                  if (customModel.trim()) {
                    updateSettings({ geminiModelId: customModel.trim() });
                    showStatus(`Active model set to ${customModel.trim()}`);
                  }
                }}
              />
            </View>
          </Card>

          {/* Local Reminders */}
          <Card style={styles.card}>
            <ThemedText type="section">Gentle Local Reminders</ThemedText>
            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <ThemedText type="smallBold">Next-feed cue reminder</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  Reschedules automatically after you save a feed
                </ThemedText>
              </View>
              <Switch
                value={settings.feedRemindersEnabled}
                onValueChange={(v) => void handleToggleReminder('feedRemindersEnabled', v)}
                trackColor={{ true: theme.primary }}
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
                trackColor={{ true: theme.veg }}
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
          </Card>

          {/* Backup & Export */}
          <Card style={styles.card}>
            <ThemedText type="section">Pediatrician Summary & Backup</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              All baby logs live strictly inside this phone. Copy a 7-day visit summary, export JSON backup, or share CSV.
            </ThemedText>
            <Button
              title="Copy 7-Day Pediatrician Summary"
              icon="copy"
              variant="veg"
              size="sm"
              onPress={() => void handleCopyDoctorSummary()}
            />
            <View style={styles.twoCol}>
              <Button title="Export JSON" icon="download" variant="secondary" size="sm" onPress={() => void handleExportJson()} style={{ flex: 1 }} />
              <Button title="Export CSV" icon="share" variant="secondary" size="sm" onPress={() => void handleExportCsv()} style={{ flex: 1 }} />
            </View>
            <Button title="Import JSON Backup" icon="upload" variant="ghost" size="sm" onPress={() => void handleImport()} />

            <View style={styles.twoCol}>
              {settings.isDemoDataLoaded ? (
                <Button title="Clear Demo Data" variant="danger" size="sm" onPress={() => { clearDemoData(); showStatus('Demo logs cleared.'); }} style={{ flex: 1 }} />
              ) : (
                <Button title="Load 7d Demo Data" variant="secondary" size="sm" onPress={() => { loadDemoData(); showStatus('7 days of sample data loaded!'); }} style={{ flex: 1 }} />
              )}
              <Button title="Reset All" variant="danger" size="sm" icon="trash" onPress={confirmReset} style={{ flex: 1 }} />
            </View>
          </Card>
        </View>
      </ScrollView>
      </KeyboardScreen>
      <ToastBanner message={statusMsg} tone="info" onDismiss={() => setStatusMsg(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { padding: Spacing.four, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.four },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  card: { gap: Spacing.three },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  profileHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, flex: 1 },
  avatar: { width: 50, height: 50, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  form: { gap: Spacing.two },
  twoCol: { flexDirection: 'row', gap: Spacing.two, alignItems: 'center' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tile: {
    flex: 1,
    borderRadius: Radius.lg,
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
    paddingVertical: Spacing.two,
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
});
