import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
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
import { SegmentedTabs } from '@/components/ui/segmented-tabs';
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
import { formatVolume, getBabyAgeBreakdown } from '@/utils/baby-age';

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
    activeTimer,
    bookmarkedGuideIds,
    addFeedLog,
    deleteFeedLog,
    addDiaperLog,
    deleteDiaperLog,
    toggleGuideBookmark,
    updateSettings,
  } = useApp();
  const diaperEnabled = settings.diaperTrackingEnabled !== false;

  const defaultFeedType: FeedType =
    profile?.primaryFeedMode === 'expressed'
      ? 'expressed'
      : profile?.primaryFeedMode === 'formula'
        ? 'formula'
        : 'breast';

  const [tab, setTab] = useState<'log' | 'guide'>('log');
  const [feedType, setFeedType] = useState<FeedType>(defaultFeedType);
  const [volumeMl, setVolumeMl] = useState(60);
  const [utensil, setUtensil] = useState<UtensilType>('paladai');
  const [formulaNote, setFormulaNote] = useState('');
  const [leftMins, setLeftMins] = useState(10);
  const [rightMins, setRightMins] = useState(10);
  const [lastSide, setLastSide] = useState<BreastSide>('left');
  const [burped, setBurped] = useState(false);
  const [spitUp, setSpitUp] = useState<SpitUpLevel>('none');
  const [mood, setMood] = useState<BabyMood>('calm');
  const [note, setNote] = useState('');
  const [minutesAgo, setMinutesAgo] = useState(0);
  const [showComfort, setShowComfort] = useState(false);
  const [showManualWhileTiming, setShowManualWhileTiming] = useState(false);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const [guideFilter, setGuideFilter] = useState<'all' | 'pinned' | GuideCategory>('all');
  const [guideQuery, setGuideQuery] = useState('');

  const summary = computeTodaySummary(feedLogs, diaperLogs, profile);
  const age = profile ? getBabyAgeBreakdown(profile.dob) : { months: 0 };

  const flashToast = (message: string, undo?: () => void) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, undo });
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  };

  const handleManualSave = () => {
    const startMs = Date.now() - minutesAgo * 60000;
    const isBreast = feedType === 'breast';
    const durationSecs = isBreast ? (leftMins + rightMins) * 60 : 12 * 60;

    const saved = addFeedLog({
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
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
    setBurped(false);
    setSpitUp('none');
    setMood('calm');
    setNote('');
    setFormulaNote('');
    setMinutesAgo(0);
    setShowComfort(false);
    flashToast('Milk feed saved!', () => deleteFeedLog(saved.id));
  };

  const confirmHideDiapers = () => {
    const doHide = () => {
      updateSettings({ diaperTrackingEnabled: false });
      flashToast('Diaper logs hidden. Restore anytime below.');
    };
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm('Hide Diaper logs from Log & Home?')) {
        doHide();
      }
      return;
    }
    Alert.alert('Hide Diaper logs?', 'You can turn them back on anytime in Baby Settings or below.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Hide', onPress: doHide },
    ]);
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

  const moodLabel = mood === 'calm' ? 'Happy' : mood === 'sleepy' ? 'Sleepy' : 'Fussy';
  const spitLabel = spitUp === 'none' ? 'No spit-up' : spitUp === 'mild' ? 'Little spit-up' : 'Lot spit-up';
  const comfortSummary = `${moodLabel} · ${burped ? 'Burped' : 'Not burped'} · ${spitLabel}`;

  const manualVisible = !activeTimer || showManualWhileTiming;

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardScreen>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[styles.scrollContent, { paddingBottom: BottomTabInset + 56 }]}>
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

            <SegmentedTabs
              items={[
                { id: 'log', label: t.logTabMilk, icon: 'log' },
                { id: 'guide', label: t.logTabGuide, icon: 'book' },
              ]}
              selectedId={tab}
              onSelect={setTab}
            />

            {tab === 'log' ? (
              <>
                <BreastTimer
                  recommendedSide={summary.recommendedSide}
                  onSaved={(saved) =>
                    flashToast('Nursing session saved!', () => deleteFeedLog(saved.id))
                  }
                />

                {/* Compact 1-Row Quick Diaper Strip */}
                {diaperEnabled ? (
                  <Card style={styles.card}>
                    <View style={styles.diaperHeader}>
                      <View style={{ flex: 1 }}>
                        <ThemedText type="headline">Diapers</ThemedText>
                        <ThemedText type="caption" themeColor="textSecondary">
                          {summary.wetDiapers} wet · {summary.dirtyDiapers} dirty today
                        </ThemedText>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Open diaper changing guide"
                        hitSlop={8}
                        onPress={() => router.push('/guide/how-to-change-diaper')}>
                        <ThemedText type="caption" style={{ color: theme.infoText, fontWeight: '700' }}>
                          Guide →
                        </ThemedText>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Hide diaper logs"
                        hitSlop={8}
                        onPress={confirmHideDiapers}>
                        <ThemedText type="caption" themeColor="textMuted" style={{ fontWeight: '600' }}>
                          Hide
                        </ThemedText>
                      </Pressable>
                    </View>

                    <View style={styles.diaperRow}>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          const entry = addDiaperLog('wet');
                          flashToast('Wet (pee) logged!', () => deleteDiaperLog(entry.id));
                        }}
                        style={[styles.diaperPill, { backgroundColor: theme.infoSoft }]}>
                        <AppIcon name="water" size={16} color={theme.infoText} />
                        <ThemedText type="smallBold" style={{ color: theme.infoText }}>
                          Wet
                        </ThemedText>
                      </Pressable>

                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          const entry = addDiaperLog('dirty');
                          flashToast('Dirty (poop) logged!', () => deleteDiaperLog(entry.id));
                        }}
                        style={[styles.diaperPill, { backgroundColor: theme.eggSoft }]}>
                        <AppIcon name="drop" size={16} color={theme.eggText} />
                        <ThemedText type="smallBold" style={{ color: theme.eggText }}>
                          Dirty
                        </ThemedText>
                      </Pressable>

                      <Pressable
                        accessibilityRole="button"
                        onPress={() => {
                          const entry = addDiaperLog('both');
                          flashToast('Wet & dirty logged!', () => deleteDiaperLog(entry.id));
                        }}
                        style={[styles.diaperPill, { backgroundColor: theme.vegSoft }]}>
                        <AppIcon name="checkCircle" size={16} color={theme.vegText} />
                        <ThemedText type="smallBold" style={{ color: theme.vegText }}>
                          Both
                        </ThemedText>
                      </Pressable>
                    </View>
                  </Card>
                ) : (
                  <Card tone="subtle" style={styles.diaperHeader}>
                    <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
                      Diaper logs are turned off.
                    </ThemedText>
                    <Button
                      title="Enable"
                      variant="secondary"
                      size="sm"
                      onPress={() => updateSettings({ diaperTrackingEnabled: true })}
                    />
                  </Card>
                )}

                {/* Manual Feed (auto-collapsed while active timer runs to avoid duplicate Comfort inputs) */}
                {!manualVisible ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setShowManualWhileTiming(true)}>
                    <Card tone="subtle" style={styles.diaperHeader}>
                      <View style={{ flex: 1 }}>
                        <ThemedText type="smallBold">Manual Feed (timer active)</ThemedText>
                        <ThemedText type="caption" themeColor="textMuted">
                          Tap if you also need to log an earlier bottle or expressed feed
                        </ThemedText>
                      </View>
                      <AppIcon name="chevronRight" size={18} color={theme.textMuted} />
                    </Card>
                  </Pressable>
                ) : (
                  <Card style={styles.card}>
                    <View style={styles.diaperHeader}>
                      <ThemedText type="section" style={{ flex: 1 }}>
                        Manual Feed
                      </ThemedText>
                      {activeTimer ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Collapse manual feed form"
                          hitSlop={8}
                          onPress={() => setShowManualWhileTiming(false)}>
                          <ThemedText type="caption" style={{ color: theme.primaryText, fontWeight: '700' }}>
                            Collapse
                          </ThemedText>
                        </Pressable>
                      ) : null}
                    </View>

                    <View style={styles.chipRow}>
                      <Chip label="Breast" selected={feedType === 'breast'} onPress={() => setFeedType('breast')} />
                      <Chip label="Formula" selected={feedType === 'formula'} onPress={() => setFeedType('formula')} />
                      <Chip label="Expressed Milk" selected={feedType === 'expressed'} onPress={() => setFeedType('expressed')} />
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
                        <ThemedText type="smallBold">
                          Volume ({formatVolume(volumeMl, settings.volumeUnit)})
                        </ThemedText>
                        <View style={styles.chipRow}>
                          {VOLUME_PRESETS.map((v) => (
                            <Chip
                              key={v}
                              label={formatVolume(v, settings.volumeUnit)}
                              selected={volumeMl === v}
                              onPress={() => setVolumeMl(v)}
                            />
                          ))}
                        </View>
                        <MiniStepper
                          label={`Fine-tune volume (${settings.volumeUnit})`}
                          value={volumeMl}
                          displayValue={formatVolume(volumeMl, settings.volumeUnit)}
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

                    {/* 1-Tap Expandable Comfort & Notes Summary Row */}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded: showComfort }}
                      onPress={() => setShowComfort((v) => !v)}
                      style={[styles.comfortSummaryRow, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
                      <ThemedText type="caption" style={{ flex: 1, fontWeight: '600' }} numberOfLines={1}>
                        {comfortSummary}
                      </ThemedText>
                      <ThemedText type="caption" style={{ color: theme.primaryText, fontWeight: '700' }}>
                        {showComfort ? 'Done' : 'Edit'}
                      </ThemedText>
                    </Pressable>

                    {showComfort ? (
                      <View style={[styles.comfortBox, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
                        <View style={styles.group}>
                          <ThemedText type="smallBold">Burped?</ThemedText>
                          <View style={styles.chipRow}>
                            <Chip label="Yes" selected={burped} onPress={() => setBurped(true)} tone="veg" />
                            <Chip label="Not yet" selected={!burped} onPress={() => setBurped(false)} />
                          </View>
                        </View>

                        <View style={styles.group}>
                          <ThemedText type="smallBold">Spit-up?</ThemedText>
                          <View style={styles.chipRow}>
                            <Chip label="None" selected={spitUp === 'none'} onPress={() => setSpitUp('none')} tone="veg" />
                            <Chip label="Little" selected={spitUp === 'mild'} onPress={() => setSpitUp('mild')} tone="egg" />
                            <Chip label="Lot" selected={spitUp === 'heavy'} onPress={() => setSpitUp('heavy')} tone="nonVeg" />
                          </View>
                        </View>

                        <View style={styles.group}>
                          <ThemedText type="smallBold">Mood</ThemedText>
                          <View style={styles.chipRow}>
                            <Chip label="Happy" selected={mood === 'calm'} onPress={() => setMood('calm')} />
                            <Chip label="Sleepy" selected={mood === 'sleepy'} onPress={() => setMood('sleepy')} />
                            <Chip label="Fussy" selected={mood === 'fussy'} onPress={() => setMood('fussy')} tone="egg" />
                          </View>
                        </View>

                        <ClearableInput
                          value={note}
                          onChangeText={setNote}
                          surfaceTone="surface"
                          placeholder="Optional note (e.g., sleepy latch, gas, comfort)"
                        />
                      </View>
                    ) : null}

                    <Button title={t.saveMilkFeed} icon="checkCircle" size="lg" onPress={handleManualSave} />
                  </Card>
                )}

                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/guide/paladai-katori-spoon')}>
                  <Card tone="vegSoft" style={styles.tipBanner}>
                    <AppIcon name="shield" size={22} color={theme.vegText} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <ThemedText type="smallBold">Feeding Tip: Spouted Cup & Posture</ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        Step-by-step cup feeding, burping, and warm-climate milk storage guides.
                      </ThemedText>
                    </View>
                    <AppIcon name="chevronRight" size={20} color={theme.vegText} />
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
                  placeholder="Search latch, spouted cup, diaper, storage..."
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
                      tone={
                        cat === 'red_flags'
                          ? 'nonVeg'
                          : cat === 'where_to_feed'
                            ? 'veg'
                            : cat === 'newborn_care'
                              ? 'info'
                              : 'primary'
                      }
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
                            color={isRed ? theme.onTint : theme.primaryText}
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
                        hitSlop={8}
                        onPress={() => {
                          toggleGuideBookmark(topic.id);
                          flashToast(isPinned ? 'Removed from pinned guides' : 'Pinned guide!');
                        }}
                        style={styles.bookmarkBtn}>
                        <AppIcon
                          name={isPinned ? 'bookmarkFill' : 'bookmark'}
                          size={20}
                          color={isPinned ? theme.vegText : theme.textMuted}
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
      <ToastBanner
        message={toast?.message ?? null}
        actionLabel={toast?.undo ? 'Undo' : undefined}
        onAction={() => {
          toast?.undo?.();
          setToast(null);
        }}
        onDismiss={() => setToast(null)}
      />
    </SafeAreaView>
  );
}

function MiniStepper({
  label,
  value,
  displayValue,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  displayValue?: string;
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
          hitSlop={6}
          onPress={() => onChange(value - step)}
          style={[styles.stepBtn, { backgroundColor: theme.surface }]}>
          <ThemedText type="headline">−</ThemedText>
        </Pressable>
        <ThemedText type="headline" style={{ minWidth: 52, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
          {displayValue ?? value}
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
          hitSlop={6}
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
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three + 2 },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  card: { gap: Spacing.three },
  group: { gap: Spacing.two },
  comfortSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    minHeight: 44,
  },
  comfortBox: {
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  diaperHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  diaperRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  diaperPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    borderRadius: Radius.full,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  stepperRow: { flexDirection: 'row', gap: Spacing.two },
  stepper: {
    flex: 1,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: Spacing.two + 2,
    gap: 6,
    alignItems: 'center',
  },
  stepperBtns: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  guideSection: { gap: Spacing.three },
  hScroll: { gap: Spacing.two, paddingVertical: 2 },
  guideCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  guideIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideBadges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  bookmarkBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
