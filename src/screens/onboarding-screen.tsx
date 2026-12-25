import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ClearableInput } from '@/components/ui/clearable-input';
import { KeyboardScreen } from '@/components/ui/keyboard-screen';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { LANGUAGE_OPTIONS } from '@/i18n/translations';
import { useApp, useT } from '@/store/app-context';
import type { DietPreference, FeedMode, Gender, RegionPreference } from '@/types/models';
import { toLocalDateKey } from '@/utils/baby-age';

function dateDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toLocalDateKey(d);
}

export function OnboardingScreen() {
  const theme = useTheme();
  const t = useT();
  const { settings, updateSettings, saveProfile, addGrowthEntry, loadDemoData } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState('');
  const [dob, setDob] = useState(dateDaysAgo(14));
  const [gender, setGender] = useState<Gender>('neutral');
  const [birthWeight, setBirthWeight] = useState('3.1');
  const [feedMode, setFeedMode] = useState<FeedMode>('mixed');
  const [diet, setDiet] = useState<DietPreference>('non_veg');
  const [region, setRegion] = useState<RegionPreference>('both');
  const [seedDemo, setSeedDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateStep1 = () => {
    if (!name.trim()) {
      setError('Please enter your baby’s name or a sweet nickname.');
      return false;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob.trim())) {
      setError('Use date format YYYY-MM-DD (or tap a quick preset below).');
      return false;
    }
    setError(null);
    return true;
  };

  const handleFinish = () => {
    const weight = Number.parseFloat(birthWeight);
    const validWeight = Number.isFinite(weight) && weight > 0.5 && weight < 25 ? weight : 3.0;

    saveProfile({
      name: name.trim(),
      dob: dob.trim(),
      gender,
      birthWeightKg: validWeight,
      primaryFeedMode: feedMode,
      dietPreference: diet,
      regionPreference: region,
    });

    if (seedDemo) {
      loadDemoData();
    } else {
      addGrowthEntry({
        date: dob.trim(),
        weightKg: validWeight,
        note: 'Birth weight',
      });
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardScreen>
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag">
          <View style={styles.inner}>
            <View style={styles.topRow}>
              <Badge label={`Step ${step} of 3`} tone="primary" />
              <ThemedText type="caption" themeColor="textMuted">
                100% local · No login needed
              </ThemedText>
            </View>

            <View style={styles.hero}>
              <View style={[styles.logoCircle, { backgroundColor: theme.primarySoft }]}>
                <AppIcon name="heart" size={28} color={theme.primary} />
              </View>
              <ThemedText type="title">Welcome to {t.appName}</ThemedText>
              <ThemedText type="default" themeColor="textSecondary">
                Calm milk tracking, feeding guides, 0–4 yr meal plans, and a caring AI assistant — saved privately on your device.
              </ThemedText>
            </View>

            {step === 1 ? (
              <Card style={styles.card}>
                <ThemedText type="section">Tell us about your baby</ThemedText>

                <View style={styles.field}>
                  <ThemedText type="smallBold">{t.languageTitle}</ThemedText>
                  <View style={styles.chipWrap}>
                    {LANGUAGE_OPTIONS.slice(0, 5).map((lang) => (
                      <Chip
                        key={lang.code}
                        label={lang.code === 'en' ? 'English' : lang.nativeLabel}
                        selected={settings.language === lang.code}
                        onPress={() => updateSettings({ language: lang.code })}
                        tone={lang.code === 'ta' ? 'veg' : 'primary'}
                      />
                    ))}
                  </View>
                </View>

                <View style={styles.field}>
                  <ThemedText type="smallBold">Baby Name or Nickname</ThemedText>
                  <ClearableInput
                    value={name}
                    onChangeText={(t) => {
                      setName(t);
                      setError(null);
                    }}
                    placeholder="e.g., Diya, Noah, Aarav, Leo"
                  />
                </View>

                <View style={styles.field}>
                  <ThemedText type="smallBold">Date of Birth (YYYY-MM-DD)</ThemedText>
                  <ClearableInput
                    value={dob}
                    onChangeText={(t) => {
                      setDob(t);
                      setError(null);
                    }}
                    placeholder="2026-12-10"
                    keyboardType="numbers-and-punctuation"
                  />
                  <View style={styles.chipWrap}>
                    <Chip label="Today" selected={dob === dateDaysAgo(0)} onPress={() => setDob(dateDaysAgo(0))} />
                    <Chip label="2 weeks" selected={dob === dateDaysAgo(14)} onPress={() => setDob(dateDaysAgo(14))} />
                    <Chip label="6 months" selected={dob === dateDaysAgo(185)} onPress={() => setDob(dateDaysAgo(185))} />
                    <Chip label="1.5 yrs" selected={dob === dateDaysAgo(550)} onPress={() => setDob(dateDaysAgo(550))} />
                  </View>
                </View>

                <View style={styles.field}>
                  <ThemedText type="smallBold">Birth Weight (kg)</ThemedText>
                  <ClearableInput
                    value={birthWeight}
                    onChangeText={setBirthWeight}
                    placeholder="3.1"
                    keyboardType="decimal-pad"
                  />
                </View>

                <View style={styles.field}>
                  <ThemedText type="smallBold">Profile Tag</ThemedText>
                  <View style={styles.chipWrap}>
                    <Chip label="Baby Girl" selected={gender === 'girl'} onPress={() => setGender('girl')} />
                    <Chip label="Baby Boy" selected={gender === 'boy'} onPress={() => setGender('boy')} />
                    <Chip label="Prefer not to say" selected={gender === 'neutral'} onPress={() => setGender('neutral')} />
                  </View>
                </View>

                {error ? (
                  <ThemedText type="small" style={{ color: theme.danger }}>
                    {error}
                  </ThemedText>
                ) : null}

                <Button
                  title="Next: Feeding Mode"
                  icon="chevronRight"
                  onPress={() => {
                    if (validateStep1()) setStep(2);
                  }}
                />
              </Card>
            ) : null}

            {step === 2 ? (
              <Card style={styles.card}>
                <ThemedText type="section">How does {name || 'baby'} mainly feed?</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  You can always log any feed type (Breast, Formula, or Expressed) anytime.
                </ThemedText>

                <View style={styles.optionList}>
                  {(
                    [
                      { id: 'breast', title: 'Breastfeeding', desc: 'Direct nursing timer + L/R side balance' },
                      { id: 'mixed', title: 'Combination (Mixed)', desc: 'Breast milk plus formula or cup top-up' },
                      { id: 'expressed', title: 'Expressed Milk (EBM)', desc: 'Pumped milk via spouted cup, spoon, or bottle' },
                      { id: 'formula', title: 'Formula Feeding', desc: 'Tracked by volume (ml/oz) & pacing cues' },
                    ] as const
                  ).map((opt) => {
                    const selected = feedMode === opt.id;
                    return (
                      <Pressable
                        key={opt.id}
                        accessibilityRole="button"
                        onPress={() => setFeedMode(opt.id)}
                        style={[
                          styles.optionCard,
                          {
                            backgroundColor: selected ? theme.primarySoft : theme.backgroundElement,
                            borderColor: selected ? theme.primary : theme.border,
                          },
                        ]}>
                        <View style={styles.optionText}>
                          <ThemedText type="headline">{opt.title}</ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">
                            {opt.desc}
                          </ThemedText>
                        </View>
                        <AppIcon
                          name={selected ? 'checkCircle' : 'drop'}
                          size={22}
                          color={selected ? theme.primary : theme.textMuted}
                        />
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.btnRow}>
                  <Button title="Back" variant="secondary" onPress={() => setStep(1)} style={styles.flex} />
                  <Button title="Next: Diet" onPress={() => setStep(3)} style={styles.flex2} />
                </View>
              </Card>
            ) : null}

            {step === 3 ? (
              <Card style={styles.card}>
                <ThemedText type="section">Regional & Diet Preferences</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Customize South Indian, North Indian, or Combined meal plans with Veg & Non-Veg options.
                </ThemedText>

                <View style={styles.chipWrap}>
                  <Chip label={t.regionSouth} selected={region === 'south_india'} onPress={() => setRegion('south_india')} tone="veg" />
                  <Chip label={t.regionNorth} selected={region === 'north_india'} onPress={() => setRegion('north_india')} tone="egg" />
                  <Chip label={t.regionBoth} selected={region === 'both'} onPress={() => setRegion('both')} />
                </View>

                <View style={styles.optionList}>
                  {(
                    [
                      { id: 'veg', title: 'Vegetarian', desc: 'Millet, lentils, rice, cottage cheese, curd, vegetables & fruit', tone: 'veg' },
                      { id: 'eggetarian', title: 'Eggetarian', desc: 'All vegetarian foods plus well-cooked egg recipes', tone: 'egg' },
                      { id: 'non_veg', title: 'Combined (Veg + Non-Veg)', desc: 'Balanced vegetarian, egg, mild chicken, fish & tender meat', tone: 'nonVeg' },
                    ] as const
                  ).map((opt) => {
                    const selected = diet === opt.id;
                    const color =
                      opt.tone === 'veg' ? theme.veg : opt.tone === 'egg' ? theme.egg : theme.nonVeg;
                    const soft =
                      opt.tone === 'veg'
                        ? theme.vegSoft
                        : opt.tone === 'egg'
                          ? theme.eggSoft
                          : theme.nonVegSoft;
                    return (
                      <Pressable
                        key={opt.id}
                        accessibilityRole="button"
                        onPress={() => setDiet(opt.id)}
                        style={[
                          styles.optionCard,
                          {
                            backgroundColor: selected ? soft : theme.backgroundElement,
                            borderColor: selected ? color : theme.border,
                          },
                        ]}>
                        <View style={styles.optionText}>
                          <ThemedText type="headline" style={{ color: selected ? color : theme.text }}>
                            {opt.title}
                          </ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">
                            {opt.desc}
                          </ThemedText>
                        </View>
                        <AppIcon name={selected ? 'checkCircle' : 'leaf'} size={22} color={selected ? color : theme.textMuted} />
                      </Pressable>
                    );
                  })}
                </View>

                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: seedDemo }}
                  onPress={() => setSeedDemo((v) => !v)}
                  style={[
                    styles.demoToggle,
                    { backgroundColor: theme.infoSoft, borderColor: theme.border },
                  ]}>
                  <AppIcon
                    name={seedDemo ? 'checkCircle' : 'info'}
                    size={20}
                    color={theme.info}
                  />
                  <View style={styles.optionText}>
                    <ThemedText type="smallBold">Include 7-day sample logs</ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      Helps preview charts right away — remove anytime in Baby Settings.
                    </ThemedText>
                  </View>
                </Pressable>

                <View style={styles.btnRow}>
                  <Button title="Back" variant="secondary" onPress={() => setStep(2)} style={styles.flex} />
                  <Button title="Start Nourish" icon="sparkles" onPress={handleFinish} style={styles.flex2} />
                </View>
                <ThemedText type="caption" themeColor="textMuted" style={{ textAlign: 'center' }}>
                  A short guided tour in your selected language will show you around next.
                </ThemedText>
              </Card>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardScreen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  flex2: {
    flex: 2,
  },
  container: {
    flexGrow: 1,
    padding: Spacing.four,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.four,
    paddingVertical: Spacing.four,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hero: {
    gap: Spacing.two,
  },
  logoCircle: {
    width: 54,
    height: 54,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    gap: Spacing.four,
  },
  field: {
    gap: Spacing.two,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  optionList: {
    gap: Spacing.two,
  },
  optionCard: {
    borderWidth: 1.5,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  optionText: {
    flex: 1,
    gap: 2,
  },
  demoToggle: {
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: Spacing.three,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  btnRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
});
