import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { BreastTimer } from '@/components/logging/breast-timer';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ClearableInput } from '@/components/ui/clearable-input';
import { KeyboardScreen } from '@/components/ui/keyboard-screen';
import { ToastBanner } from '@/components/ui/toast-banner';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { GUIDE_CATEGORY_LABELS, INDIAN_FEEDING_GUIDES } from '@/data/indian-guides';
import { useTheme } from '@/hooks/use-theme';
import { useApp, useT } from '@/store/app-context';
import type {
  BabyMood,
  BreastSide,
  FeedType,
  GuideCategory,
  SpitUpLevel,
  UtensilType,
} from '@/types/models';
import { computeTodaySummary } from '@/utils/analytics';
import { getBabyAgeBreakdown } from '@/utils/baby-age';

const VOLUME_PRESETS = [30, 60, 90, 120, 150];

export function LogScreenBody() {
  const theme = useTheme();
  const router = useRouter();
  const t = useT();
  const {
    profile,
    feedLogs,
    diaperLogs,
    settings,
    bookmarkedGuideIds,
    addFeedLog,
    addDiaperLog,
    toggleGuideBookmark,
    updateSettings,
  } = useApp();
  const diaperEnabled = settings.diaperTrackingEnabled !== false;

  const [tab, setTab] = useState<'log' | 'guide'>('log');
  const [feedType, setFeedType] = useState<FeedType>('formula');
  const [volumeMl, setVolumeMl] = useState(60);
  const [utensil, setUtensil] = useState<UtensilType>('paladai');
  const [formulaNote, setFormulaNote] = useState('');
  const [leftMins, setLeftMins] = useState(10);
  const [rightMins, setRightMins] = useState(10);
  const [lastSide, setLastSide] = useState<BreastSide>('left');
  const [burped, setBurped] = useState(true);
  const [spitUp, setSpitUp] = useState<SpitUpLevel>('none');
  const [mood, setMood] = useState<BabyMood>('calm');
  const [note, setNote] = useState('');
  const [minutesAgo, setMinutesAgo] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const [guideFilter, setGuideFilter] = useState<'all' | 'pinned' | GuideCategory>('all');
  const [guideQuery, setGuideQuery] = useState('');

  const summary = computeTodaySummary(feedLogs, diaperLogs, profile);
  const age = profile ? getBabyAgeBreakdown(profile.dob) : { months: 0 };

  const flashToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleManualSave = () => {
    const startMs = Date.now() - minutesAgo * 60000;
    const isBreast = feedType === 'breast';
    const durationSecs = isBreast ? (leftMins + rightMins) * 60 : 12 * 60;

    addFeedLog({
      type: feedType,
      startedAt: new Date(startMs).toISOString(),
      endedAt: new Date(startMs + durationSecs * 1000).toISOString(),
      leftSeconds: isBreast ? leftMins * 60 : 0,
      rightSeconds: isBreast ? rightMins * 60 : 0,
      lastSide: isBreast ? lastSide : undefined,
      volumeMl: isBreast ? undefined : volumeMl,
      utensil: isBreast ? 'breast' : utensil,
      formulaNote: feedType === 'formula' && formulaNote.trim() ? formulaNote.trim() : undefined,
      burped,
      spitUp,
      mood,
      note: note.trim() || undefined,
    });

    if (Platform.OS === 'ios') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setNote('');
    setFormulaNote('');
    setMinutesAgo(0);
    flashToast('Milk feed saved to device!');
  };

  const filteredGuides = useMemo(() => {
    const q = guideQuery.trim().toLowerCase();
    return INDIAN_FEEDING_GUIDES.filter((g) => {
      if (guideFilter === 'pinned' && !bookmarkedGuideIds.includes(g.id)) return false;
      if (guideFilter !== 'all' && guideFilter !== 'pinned' && g.category !== guideFilter) return false;
      if (q && !`${g.title} ${g.subtitle} ${g.keyTakeaway}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      const aPin = bookmarkedGuideIds.includes(a.id) ? 0 : 1;
      const bPin = bookmarkedGuideIds.includes(b.id) ? 0 : 1;
      if (aPin !== bPin) return aPin - bPin;
      const aMatch = age.months >= a.minAgeMonths && age.months <= a.maxAgeMonths ? 0 : 1;
      const bMatch = age.months >= b.minAgeMonths && age.months <= b.maxAgeMonths ? 0 : 1;
      return aMatch - bMatch;
    });
  }, [age.months, bookmarkedGuideIds, guideFilter, guideQuery]);

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardScreen>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[styles.scrollContent, { paddingBottom: BottomTabInset + 32 }]}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <ThemedText type="title">{t.logTitle}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {t.logSubtitle}
              </ThemedText>
            </View>
            <Button
              title="History"
              variant="secondary"
              size="sm"
              icon="calendar"
              onPress={() => router.push('/history')}
            />
          </View>

          <View style={[styles.segmentBar, { backgroundColor: theme.backgroundElement }]}>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === 'log' }}
              onPress={() => setTab('log')}
              style={[
                styles.segmentBtn,
                tab === 'log' ? { backgroundColor: theme.surface } : null,
              ]}>
              <AppIcon name="log" size={16} color={tab === 'log' ? theme.primary : theme.textMuted} />
              <ThemedText type="smallBold" style={{ color: tab === 'log' ? theme.text : theme.textMuted }}>
                {t.logTabMilk}
              </ThemedText>
            </Pressable>

            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === 'guide' }}
              onPress={() => setTab('guide')}
              style={[
                styles.segmentBtn,
                tab === 'guide' ? { backgroundColor: theme.surface } : null,
              ]}>
              <AppIcon name="book" size={16} color={tab === 'guide' ? theme.veg : theme.textMuted} />
              <ThemedText type="smallBold" style={{ color: tab === 'guide' ? theme.text : theme.textMuted }}>
                {t.logTabGuide}
              </ThemedText>
            </Pressable>
          </View>

          {tab === 'log' ? (
            <>
              <BreastTimer
                recommendedSide={summary.recommendedSide}
                onSaved={() => flashToast('Nursing session saved!')}
              />

              {/* Manual Milk Entry */}
              <Card style={styles.card}>
                <ThemedText type="section">Quick / Manual Entry</ThemedText>
                <ThemedText type="caption" themeColor="textMuted">
                  Great for formula, expressed milk via paladai, or a past 2 AM feed.
                </ThemedText>

                <View style={styles.chipRow}>
                  <Chip label="Breast" selected={feedType === 'breast'} onPress={() => setFeedType('breast')} />
                  <Chip label="Formula" selected={feedType === 'formula'} onPress={() => setFeedType('formula')} />
                  <Chip label="Expressed (EBM)" selected={feedType === 'expressed'} onPress={() => setFeedType('expressed')} />
                </View>

                {feedType === 'breast' ? (
                  <View style={styles.group}>
                    <View style={styles.stepperRow}>
                      <MiniStepper label="Left (min)" value={leftMins} onChange={(v) => setLeftMins(Math.max(0, Math.min(90, v)))} />
                      <MiniStepper label="Right (min)" value={rightMins} onChange={(v) => setRightMins(Math.max(0, Math.min(90, v)))} />
                    </View>
                    <ThemedText type="smallBold">Ended on side</ThemedText>
                    <View style={styles.chipRow}>
                      <Chip label="Left" selected={lastSide === 'left'} onPress={() => setLastSide('left')} />
                      <Chip label="Right" selected={lastSide === 'right'} onPress={() => setLastSide('right')} />
                    </View>
                  </View>
                ) : (
                  <View style={styles.group}>
                    <ThemedText type="smallBold">Volume ({volumeMl} ml)</ThemedText>
                    <View style={styles.chipRow}>
                      {VOLUME_PRESETS.map((v) => (
                        <Chip key={v} label={`${v} ml`} selected={volumeMl === v} onPress={() => setVolumeMl(v)} />
                      ))}
                    </View>
                    <MiniStepper
                      label="Fine-tune volume (ml)"
                      value={volumeMl}
                      step={5}
                      onChange={(v) => setVolumeMl(Math.max(5, Math.min(350, v)))}
                    />

                    <ThemedText type="smallBold">Feeding Utensil</ThemedText>
                    <View style={styles.chipRow}>
                      <Chip label="Spouted Cup" selected={utensil === 'paladai'} onPress={() => setUtensil('paladai')} tone="veg" />
                      <Chip label="Bowl & Spoon" selected={utensil === 'katori_spoon'} onPress={() => setUtensil('katori_spoon')} tone="veg" />
                      <Chip label="Bottle" selected={utensil === 'bottle'} onPress={() => setUtensil('bottle')} />
                    </View>

                    {feedType === 'formula' ? (
                      <ClearableInput
                        value={formulaNote}
                        onChangeText={setFormulaNote}
                        placeholder="Formula brand / scoop ratio (e.g., 2 scoops : 60 ml)"
                      />
                    ) : null}
                  </View>
                )}

                <View style={styles.group}>
                  <ThemedText type="smallBold">When did this feed happen?</ThemedText>
                  <View style={styles.chipRow}>
                    <Chip label="Just now" selected={minutesAgo === 0} onPress={() => setMinutesAgo(0)} />
                    <Chip label="30m ago" selected={minutesAgo === 30} onPress={() => setMinutesAgo(30)} />
                    <Chip label="1h ago" selected={minutesAgo === 60} onPress={() => setMinutesAgo(60)} />
                    <Chip label="2h ago" selected={minutesAgo === 120} onPress={() => setMinutesAgo(120)} />
                  </View>
                </View>

                <View style={[styles.comfortBox, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
                  <View style={styles.group}>
                    <ThemedText type="smallBold">Did baby burp?</ThemedText>
                    <ThemedText type="caption" themeColor="textMuted">
                      Tap Yes after gentle back patting upright helps release trapped air.
                    </ThemedText>
                    <View style={styles.chipRow}>
                      <Chip label="Yes, burped" selected={burped} onPress={() => setBurped(true)} tone="veg" />
                      <Chip label="Not yet" selected={!burped} onPress={() => setBurped(false)} />
                    </View>
                  </View>

                  <View style={[styles.thinDivider, { backgroundColor: theme.border }]} />

                  <View style={styles.group}>
                    <ThemedText type="smallBold">Any milk spit-up?</ThemedText>
                    <ThemedText type="caption" themeColor="textMuted">
                      Small dribbles after feeding are common. Log large or forceful amounts for your doctor.
                    </ThemedText>
                    <View style={styles.chipRow}>
                      <Chip label="None" selected={spitUp === 'none'} onPress={() => setSpitUp('none')} tone="veg" />
                      <Chip label="Small dribble" selected={spitUp === 'mild'} onPress={() => setSpitUp('mild')} tone="egg" />
                      <Chip label="Large amount" selected={spitUp === 'heavy'} onPress={() => setSpitUp('heavy')} tone="nonVeg" />
                    </View>
                  </View>

                  <View style={[styles.thinDivider, { backgroundColor: theme.border }]} />

                  <View style={styles.group}>
                    <ThemedText type="smallBold">How is baby’s mood?</ThemedText>
                    <View style={styles.chipRow}>
                      <Chip label="Calm & happy" selected={mood === 'calm'} onPress={() => setMood('calm')} />
                      <Chip label="Sleepy" selected={mood === 'sleepy'} onPress={() => setMood('sleepy')} />
                      <Chip label="Fussy" selected={mood === 'fussy'} onPress={() => setMood('fussy')} tone="egg" />
                    </View>
                  </View>
                </View>

                <ClearableInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="Optional note (e.g., sleepy latch, gas, comfort)"
                />

                <Button title={t.saveMilkFeed} icon="checkCircle" size="lg" onPress={handleManualSave} />
              </Card>

              {/* Optional Quick Diaper Check Card */}
              {diaperEnabled ? (
                <Card style={styles.card}>
                  <View style={styles.diaperHeader}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <ThemedText type="headline">Quick Diaper Check</ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        Today: {summary.wetDiapers} wet (pee) · {summary.dirtyDiapers} dirty (poop)
                      </ThemedText>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        updateSettings({ diaperTrackingEnabled: false });
                        flashToast('Diaper logs hidden — turn back on anytime.');
                      }}>
                      <ThemedText type="caption" themeColor="textMuted" style={{ fontWeight: '600' }}>
                        Hide
                      </ThemedText>
                    </Pressable>
                  </View>

                  <ThemedText type="caption" themeColor="textMuted">
                    After baby is 6 days old, 6+ heavy wet diapers in 24 hours reassures you they are drinking enough milk.
                  </ThemedText>

                  <View style={styles.diaperTileRow}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        addDiaperLog('wet');
                        flashToast('Wet (pee) diaper logged!');
                      }}
                      style={({ pressed }) => [
                        styles.diaperTile,
                        { backgroundColor: theme.infoSoft, opacity: pressed ? 0.78 : 1 },
                      ]}>
                      <AppIcon name="water" size={20} color={theme.info} />
                      <ThemedText type="smallBold" style={{ color: theme.info }}>
                        Wet
                      </ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        Pee only
                      </ThemedText>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        addDiaperLog('dirty');
                        flashToast('Dirty (poop) diaper logged!');
                      }}
                      style={({ pressed }) => [
                        styles.diaperTile,
                        { backgroundColor: theme.eggSoft, opacity: pressed ? 0.78 : 1 },
                      ]}>
                      <AppIcon name="drop" size={20} color={theme.egg} />
                      <ThemedText type="smallBold" style={{ color: theme.egg }}>
                        Dirty
                      </ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        Poop only
                      </ThemedText>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        addDiaperLog('both');
                        flashToast('Wet & dirty diaper logged!');
                      }}
                      style={({ pressed }) => [
                        styles.diaperTile,
                        { backgroundColor: theme.vegSoft, opacity: pressed ? 0.78 : 1 },
                      ]}>
                      <AppIcon name="checkCircle" size={20} color={theme.veg} />
                      <ThemedText type="smallBold" style={{ color: theme.veg }}>
                        Both
                      </ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        Pee & poop
                      </ThemedText>
                    </Pressable>
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push('/guide/how-to-change-diaper')}
                    style={[styles.diaperGuideBtn, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
                    <AppIcon name="book" size={16} color={theme.info} />
                    <ThemedText type="smallBold" style={{ flex: 1, color: theme.info }}>
                      How to change a diaper & daily guide
                    </ThemedText>
                    <AppIcon name="chevronRight" size={16} color={theme.info} />
                  </Pressable>
                </Card>
              ) : (
                <Card tone="subtle" style={styles.diaperHeader}>
                  <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
                    Diaper logs are turned off.
                  </ThemedText>
                  <Button
                    title="Enable Diaper Logs"
                    variant="secondary"
                    size="sm"
                    onPress={() => updateSettings({ diaperTrackingEnabled: true })}
                  />
                </Card>
              )}

              {/* Contextual Recommendation Preview */}
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/guide/paladai-katori-spoon')}>
                <Card tone="vegSoft" style={styles.tipBanner}>
                  <AppIcon name="shield" size={22} color={theme.veg} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <ThemedText type="smallBold">Feeding Tip: Spouted Cup & Posture</ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      Read step-by-step cup feeding, burping, and warm-climate milk storage guides.
                    </ThemedText>
                  </View>
                  <AppIcon name="chevronRight" size={20} color={theme.veg} />
                </Card>
              </Pressable>
            </>
          ) : (
            <View style={styles.guideSection}>
              <ClearableInput
                value={guideQuery}
                onChangeText={setGuideQuery}
                surfaceTone="surface"
                leadingIcon="search"
                placeholder="Search latch, spouted cup, storage, honey, burping..."
              />

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                <Chip label="All" selected={guideFilter === 'all'} onPress={() => setGuideFilter('all')} />
                <Chip label={`Pinned (${bookmarkedGuideIds.length})`} icon="bookmarkFill" selected={guideFilter === 'pinned'} onPress={() => setGuideFilter('pinned')} tone="veg" />
                {(Object.keys(GUIDE_CATEGORY_LABELS) as GuideCategory[]).map((cat) => (
                  <Chip
                    key={cat}
                    label={GUIDE_CATEGORY_LABELS[cat]}
                    selected={guideFilter === cat}
                    onPress={() => setGuideFilter(cat)}
                    tone={cat === 'red_flags' ? 'nonVeg' : cat === 'where_to_feed' ? 'veg' : 'primary'}
                  />
                ))}
              </ScrollView>

              {filteredGuides.map((topic) => {
                const isRed = topic.category === 'red_flags';
                const isPinned = bookmarkedGuideIds.includes(topic.id);
                const matchesAge = age.months >= topic.minAgeMonths && age.months <= topic.maxAgeMonths;
                return (
                  <Card key={topic.id} tone={isRed ? 'dangerSoft' : 'surface'} style={styles.guideCard}>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => router.push(`/guide/${topic.id}`)}
                      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.three }}>
                      <View
                        style={[
                          styles.guideIcon,
                          { backgroundColor: isRed ? theme.danger : theme.primarySoft },
                        ]}>
                        <AppIcon
                          name={(topic.icon as AppIconName) || 'book'}
                          size={20}
                          color={isRed ? theme.onTint : theme.primary}
                        />
                      </View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={styles.guideBadges}>
                          <Badge label={GUIDE_CATEGORY_LABELS[topic.category]} tone={isRed ? 'danger' : 'info'} />
                          {matchesAge && !isRed ? <Badge label="For your baby" tone="veg" /> : null}
                        </View>
                        <ThemedText type="headline">{topic.title}</ThemedText>
                        <ThemedText type="caption" themeColor="textSecondary">
                          {topic.subtitle} · {topic.readMinutes} min read
                        </ThemedText>
                      </View>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={isPinned ? 'Unpin guide' : 'Pin guide'}
                      onPress={() => {
                        toggleGuideBookmark(topic.id);
                        flashToast(isPinned ? 'Removed from pinned guides' : 'Pinned guide!');
                      }}
                      style={{ padding: Spacing.two }}>
                      <AppIcon
                        name={isPinned ? 'bookmarkFill' : 'bookmark'}
                        size={20}
                        color={isPinned ? theme.veg : theme.textMuted}
                      />
                    </Pressable>
                  </Card>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
      </KeyboardScreen>
      <ToastBanner message={toast} onDismiss={() => setToast(null)} />
    </SafeAreaView>
  );
}

function MiniStepper({
  label,
  value,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  step?: number;
  onChange: (next: number) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.stepper, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
      <ThemedText type="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
      <View style={styles.stepperBtns}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label}`}
          onPress={() => onChange(value - step)}
          style={[styles.stepBtn, { backgroundColor: theme.surface }]}>
          <ThemedText type="headline">−</ThemedText>
        </Pressable>
        <ThemedText type="headline" style={{ minWidth: 38, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
          {value}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
          onPress={() => onChange(value + step)}
          style={[styles.stepBtn, { backgroundColor: theme.surface }]}>
          <ThemedText type="headline">+</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { padding: Spacing.four, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.four },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  segmentBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radius.md,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.two + 2,
    borderRadius: Radius.sm,
    minHeight: 42,
  },
  toast: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  card: { gap: Spacing.three },
  group: { gap: Spacing.two },
  comfortBox: {
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  thinDivider: { height: 1 },
  diaperHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  diaperTileRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  diaperTile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    minHeight: 78,
  },
  diaperGuideBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  stepperRow: { flexDirection: 'row', gap: Spacing.two },
  stepper: {
    flex: 1,
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.two + 2,
    gap: 6,
    alignItems: 'center',
  },
  stepperBtns: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  guideSection: { gap: Spacing.three },
  hScroll: { gap: Spacing.two, paddingVertical: 2 },
  guideCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  guideIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
