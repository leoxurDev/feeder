import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { NextFeedRing } from '@/components/dashboard/next-feed-ring';
import { AppTourModal } from '@/components/onboarding/app-tour-modal';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CuteBabyAvatar } from '@/components/ui/cute-baby-avatar';
import { SegmentedTabs } from '@/components/ui/segmented-tabs';
import { ToastBanner } from '@/components/ui/toast-banner';
import { VaccineTrackerModal } from '@/components/vaccines/vaccine-tracker-modal';
import { HomeWidgetBoard, WidgetStudioModal } from '@/components/widgets/app-widgets';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { getNextPriorityVaccines } from '@/data/indian-vaccines';
import { getFoodById } from '@/data/meal-plans';
import { getGreetingForHour, MOM_ENCOURAGEMENTS } from '@/data/mom-care';
import { useIsDarkMode, useTheme } from '@/hooks/use-theme';
import { useApp, useT } from '@/store/app-context';
import { computeTodaySummary, sortLogsNewestFirst } from '@/utils/analytics';
import {
  formatTimeShort,
  formatTimerClock,
  formatVolume,
  getBabyAgeBreakdown,
  getStageForAgeMonths,
  toLocalDateKey,
} from '@/utils/baby-age';

type HomeSection = 'today' | 'widgets';

export function HomeScreenBody() {
  const theme = useTheme();
  const isDark = useIsDarkMode();
  const router = useRouter();
  const t = useT();
  const {
    profile,
    feedLogs,
    diaperLogs,
    mealLogs,
    checklists,
    settings,
    activeTimer,
    vaccineRecords,
    addDiaperLog,
    deleteDiaperLog,
    toggleDailyChecklist,
    adjustMomWater,
    updateSettings,
  } = useApp();

  const [section, setSection] = useState<HomeSection>('today');
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const [showVaccines, setShowVaccines] = useState(false);
  const [showWidgetStudio, setShowWidgetStudio] = useState(false);
  const [encourageIdx, setEncourageIdx] = useState(() => new Date().getDate() % MOM_ENCOURAGEMENTS.length);
  const [, setTick] = useState(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const diaperEnabled = settings.diaperTrackingEnabled !== false;
  const vaccineEnabled = settings.vaccineTrackingEnabled !== false;
  const showAutoTour = !!profile && settings.hasCompletedTour !== true;

  const flash = (message: string, undo?: () => void) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, undo });
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), activeTimer?.isRunning ? 1000 : 30000);
    return () => clearInterval(id);
  }, [activeTimer?.isRunning]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const tapFeedback = () => {
    if (Platform.OS === 'ios') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
  };

  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const age = profile ? getBabyAgeBreakdown(profile.dob, now) : null;
  const stage = getStageForAgeMonths(age?.months ?? 0);
  const summary = computeTodaySummary(feedLogs, diaperLogs, profile, now);
  const todayChecklist = checklists[todayKey] ?? {
    dateKey: todayKey,
    vitD3Given: false,
    ironDropsGiven: false,
    momWaterGlasses: 0,
  };
  const greeting = getGreetingForHour(now.getHours());
  const encouragement = MOM_ENCOURAGEMENTS[encourageIdx % MOM_ENCOURAGEMENTS.length];
  const momWater = todayChecklist.momWaterGlasses ?? 0;
  const todayMeals = mealLogs.filter((m) => m.dateKey === todayKey);
  const todayMealCals = todayMeals.reduce(
    (sum, m) => sum + (getFoodById(m.foodId)?.nutrition.caloriesKcal ?? 0),
    0
  );
  const recentFeeds = sortLogsNewestFirst(feedLogs).slice(0, 3);

  const vaccineSummary = profile ? getNextPriorityVaccines(profile.dob, vaccineRecords, now) : null;
  const priorityVaccine =
    vaccineSummary?.overdue[0] ??
    vaccineSummary?.dueSoon[0] ??
    vaccineSummary?.nextMilestoneItems[0] ??
    null;
  const vaccineUrgent = (vaccineSummary?.overdue.length ?? 0) > 0;
  const vaccineDueSoon = (vaccineSummary?.dueSoon.length ?? 0) > 0;
  const isBirthConfirmOnly =
    !vaccineUrgent &&
    vaccineDueSoon &&
    priorityVaccine?.item.stageLabel === 'At Birth';

  const vaccineTileValue = vaccineUrgent
    ? `${vaccineSummary?.overdue.length} Overdue`
    : isBirthConfirmOnly
      ? 'Birth Shots'
      : vaccineDueSoon && priorityVaccine
        ? priorityVaccine.daysUntilDue <= 0
          ? 'Due now'
          : `In ${priorityVaccine.daysUntilDue}d`
        : priorityVaccine
          ? priorityVaccine.item.stageLabel
          : 'All Done';

  const nextFeedVolText =
    summary.volumeMl > 0
      ? formatVolume(summary.volumeMl, settings.volumeUnit)
      : `${Math.round(summary.nursingSeconds / 60)}m nursed`;

  const liveTimerSecs = activeTimer
    ? activeTimer.leftAccumulatedSeconds +
      activeTimer.rightAccumulatedSeconds +
      (activeTimer.isRunning && activeTimer.segmentStartedAt
        ? Math.max(0, Math.floor((Date.now() - activeTimer.segmentStartedAt) / 1000))
        : 0)
    : 0;

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <AppTourModal
        visible={showAutoTour}
        onClose={() => updateSettings({ hasCompletedTour: true })}
      />
      <VaccineTrackerModal
        visible={showVaccines}
        onClose={() => setShowVaccines(false)}
      />
      <WidgetStudioModal
        visible={showWidgetStudio}
        onClose={() => setShowWidgetStudio(false)}
      />

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.scrollContent, { paddingBottom: BottomTabInset + 56 }]}>
        <View style={styles.inner}>
          {/* 1. Playful Minimal Header */}
          <View style={styles.headerRow}>
            <View style={styles.headerIdentity}>
              <CuteBabyAvatar size={52} />
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="caption" themeColor="textMuted">
                  {greeting.title}
                </ThemedText>
                <ThemedText type="subtitle" numberOfLines={1}>
                  {profile?.name ?? 'Baby'}
                </ThemedText>
                <View style={styles.pillRow}>
                  <Badge label={age?.label ?? 'Newborn'} tone="primary" />
                  <Badge label={stage.shortLabel} tone="veg" />
                </View>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isDark ? 'Switch to Day mode' : 'Switch to 3 AM Night mode'}
              onPress={() => updateSettings({ themeMode: isDark ? 'day' : 'night' })}
              style={({ pressed }) => [
                styles.moonBtn,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  transform: [{ scale: pressed ? 0.94 : 1 }],
                },
              ]}>
              <AppIcon
                name={isDark ? 'sun' : 'moon'}
                size={20}
                color={isDark ? theme.eggText : theme.lavenderText}
              />
              <ThemedText type="caption" style={{ fontWeight: '700', color: theme.textSecondary }}>
                {isDark ? 'Day' : '3 AM'}
              </ThemedText>
            </Pressable>
          </View>

          {/* Active Live Timer Pill (shows live MM:SS & Paused state!) */}
          {activeTimer ? (
            <Animated.View entering={FadeInDown.duration(200)}>
              <Pressable accessibilityRole="button" onPress={() => router.push('/log')}>
                <Card tone={activeTimer.isRunning ? 'vegSoft' : 'eggSoft'} style={styles.livePill}>
                  <View
                    style={[
                      styles.liveDot,
                      { backgroundColor: activeTimer.isRunning ? theme.veg : theme.egg },
                    ]}
                  />
                  <ThemedText
                    type="smallBold"
                    style={{
                      flex: 1,
                      color: activeTimer.isRunning ? theme.vegText : theme.eggText,
                      fontVariant: ['tabular-nums'],
                    }}>
                    {activeTimer.isRunning ? 'Live' : 'Paused'} ·{' '}
                    {activeTimer.activeSide === 'left' ? 'Left' : 'Right'} ·{' '}
                    {formatTimerClock(liveTimerSecs)}
                  </ThemedText>
                  <Badge label="OPEN" tone={activeTimer.isRunning ? 'veg' : 'egg'} />
                </Card>
              </Pressable>
            </Animated.View>
          ) : null}

          {/* 2. Hero Next Feed Card */}
          <Animated.View entering={FadeInDown.duration(240)}>
            <Card elevated style={styles.heroCard}>
              <View style={styles.heroRow}>
                <NextFeedRing
                  minutesSinceLastFeed={summary.minutesSinceLastFeed}
                  targetIntervalMins={summary.targetIntervalMins}
                />
                <View style={styles.heroRight}>
                  <ThemedText type="section">
                    {summary.lastFeed ? t.nextFeedStatus : 'Ready for Feed #1'}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {summary.lastFeed
                      ? `Last ${formatTimeShort(summary.lastFeed.startedAt)} · Start ${
                          summary.recommendedSide === 'left' ? 'Left' : 'Right'
                        }`
                      : `Every ${(summary.targetIntervalMins / 60).toFixed(1)}h · Start ${
                          summary.recommendedSide === 'left' ? 'Left' : 'Right'
                        }`}
                  </ThemedText>
                  <Button
                    title="Log Feed"
                    icon="plus"
                    size="md"
                    onPress={() => router.push('/log')}
                    style={{ marginTop: 4 }}
                  />
                </View>
              </View>
            </Card>
          </Animated.View>

          {/* 3. Big Playful 2×2 Quick Tiles (Protected +1 buttons inside Diaper & Water!) */}
          <Animated.View entering={FadeInDown.duration(260).delay(40)} style={styles.tileGrid}>
            <View style={styles.tileRow}>
              <QuickTile
                icon="log"
                title="Milk"
                value={`${summary.feedCount} feeds`}
                sub={nextFeedVolText}
                bg={theme.primarySoft}
                accent={theme.primaryText}
                onPress={() => router.push('/log')}
              />
              {diaperEnabled ? (
                <View style={[styles.tile, { backgroundColor: theme.infoSoft }]}>
                  <View style={styles.tileTop}>
                    <View style={[styles.tileIcon, { backgroundColor: theme.surface }]}>
                      <AppIcon name="water" size={18} color={theme.infoText} />
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Open diaper changing guide"
                      hitSlop={6}
                      onPress={() => router.push('/guide/how-to-change-diaper')}>
                      <ThemedText type="caption" style={{ color: theme.infoText, fontWeight: '700' }}>
                        Guide →
                      </ThemedText>
                    </Pressable>
                  </View>
                  <ThemedText type="section" numberOfLines={1} style={{ color: theme.text }}>
                    {summary.wetDiapers}W · {summary.dirtyDiapers}D
                  </ThemedText>
                  <View style={styles.inlineBtnRow}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Log one wet diaper"
                      onPress={() => {
                        tapFeedback();
                        const entry = addDiaperLog('wet');
                        flash('Wet diaper +1 logged!', () => deleteDiaperLog(entry.id));
                      }}
                      style={[styles.inlineActionBtn, { backgroundColor: theme.surface, flex: 1 }]}>
                      <ThemedText type="caption" style={{ color: theme.infoText, fontWeight: '700' }}>
                        +Wet
                      </ThemedText>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Log one dirty diaper"
                      onPress={() => {
                        tapFeedback();
                        const entry = addDiaperLog('dirty');
                        flash('Dirty diaper +1 logged!', () => deleteDiaperLog(entry.id));
                      }}
                      style={[styles.inlineActionBtn, { backgroundColor: theme.surface, flex: 1 }]}>
                      <ThemedText type="caption" style={{ color: theme.eggText, fontWeight: '700' }}>
                        +Dirty
                      </ThemedText>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <QuickTile
                  icon="meals"
                  title="Meals"
                  value={`${todayMeals.length} today`}
                  sub="0–4 yrs"
                  bg={theme.infoSoft}
                  accent={theme.infoText}
                  onPress={() => router.push('/meals')}
                />
              )}
            </View>

            <View style={styles.tileRow}>
              {vaccineEnabled ? (
                <QuickTile
                  icon="shield"
                  title="Vaccines"
                  value={vaccineTileValue}
                  sub={
                    vaccineUrgent
                      ? 'Tap urgently'
                      : isBirthConfirmOnly
                        ? 'Confirm hospital'
                        : `${vaccineSummary?.completedCount ?? 0}/${vaccineSummary?.totalCount ?? 0} done`
                  }
                  bg={
                    vaccineUrgent
                      ? theme.dangerSoft
                      : isBirthConfirmOnly
                        ? theme.infoSoft
                        : vaccineDueSoon
                          ? theme.eggSoft
                          : theme.lavenderSoft
                  }
                  accent={
                    vaccineUrgent
                      ? theme.dangerText
                      : isBirthConfirmOnly
                        ? theme.infoText
                        : vaccineDueSoon
                          ? theme.eggText
                          : theme.lavenderText
                  }
                  onPress={() => setShowVaccines(true)}
                />
              ) : (
                <QuickTile
                  icon="sparkles"
                  title="Assistant"
                  value="Ask AI"
                  sub="Recipes & help"
                  bg={theme.lavenderSoft}
                  accent={theme.lavenderText}
                  onPress={() => router.push('/chat')}
                />
              )}

              <View style={[styles.tile, { backgroundColor: theme.vegSoft }]}>
                <View style={styles.tileTop}>
                  <View style={[styles.tileIcon, { backgroundColor: theme.surface }]}>
                    <AppIcon name="heart" size={18} color={theme.vegText} />
                  </View>
                  <ThemedText type="caption" style={{ color: theme.vegText, fontWeight: '700' }}>
                    Water
                  </ThemedText>
                </View>
                <ThemedText type="section" numberOfLines={1} style={{ color: theme.text }}>
                  {momWater} / 8
                </ThemedText>
                <View style={styles.inlineBtnRow}>
                  {momWater > 0 ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Remove one glass of water"
                      onPress={() => {
                        tapFeedback();
                        adjustMomWater(todayKey, -1);
                        flash(`Water ${Math.max(0, momWater - 1)}/8`, () =>
                          adjustMomWater(todayKey, 1)
                        );
                      }}
                      style={[styles.minusBtn, { backgroundColor: theme.surface }]}>
                      <ThemedText type="caption" style={{ color: theme.vegText, fontWeight: '700' }}>
                        −
                      </ThemedText>
                    </Pressable>
                  ) : null}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Add one glass of water"
                    onPress={() => {
                      tapFeedback();
                      if (momWater >= 16) {
                        flash('Maximum 16 glasses logged today');
                        return;
                      }
                      const next = momWater + 1;
                      adjustMomWater(todayKey, 1);
                      flash(
                        next >= 8 ? `Water ${next}/8 — goal reached!` : `Water ${next}/8!`,
                        () => adjustMomWater(todayKey, -1)
                      );
                    }}
                    style={[styles.inlineActionBtn, { backgroundColor: theme.surface, flex: 1 }]}>
                    <ThemedText type="caption" style={{ color: theme.vegText, fontWeight: '700' }}>
                      +1 Glass
                    </ThemedText>
                  </Pressable>
                </View>
              </View>
            </View>
          </Animated.View>

          {/* 4. Minimal 2-Pill Switcher (Today & Widgets — Trends live in Baby tab!) */}
          <SegmentedTabs
            items={[
              { id: 'today', label: 'Today', icon: 'sun' },
              { id: 'widgets', label: 'Widgets', icon: 'sparkles' },
            ]}
            selectedId={section}
            onSelect={setSection}
          />

          {/* TODAY */}
          {section === 'today' ? (
            <Animated.View entering={FadeInDown.duration(220)} style={styles.sectionStack}>
              {/* Daily Mom Cheer + Gentle Tip */}
              <Card tone="eggSoft" style={styles.cheerCard}>
                <View style={styles.cheerRow}>
                  <View style={[styles.smallIconCircle, { backgroundColor: theme.surface }]}>
                    <AppIcon name={greeting.icon} size={17} color={theme.eggText} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <ThemedText type="smallBold" style={{ lineHeight: 20 }}>
                      “{encouragement.text}”
                    </ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {greeting.subtitle}
                    </ThemedText>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Next note"
                    hitSlop={8}
                    onPress={() => setEncourageIdx((i) => (i + 1) % MOM_ENCOURAGEMENTS.length)}
                    style={[styles.refreshBtn, { backgroundColor: theme.surface }]}>
                    <AppIcon name="refresh" size={15} color={theme.eggText} />
                  </Pressable>
                </View>
              </Card>

              {/* Daily Drops */}
              <View style={styles.rowBetween}>
                <ThemedText type="headline">Daily Drops</ThemedText>
                <Pressable
                  accessibilityRole="button"
                  hitSlop={6}
                  onPress={() => router.push('/profile?section=trends')}>
                  <ThemedText type="caption" style={{ color: theme.primaryText, fontWeight: '700' }}>
                    Trends →
                  </ThemedText>
                </Pressable>
              </View>
              <View style={styles.tileRow}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: todayChecklist.vitD3Given }}
                  onPress={() => {
                    tapFeedback();
                    toggleDailyChecklist(todayKey, 'vitD3Given');
                    flash(!todayChecklist.vitD3Given ? 'Vitamin D3 checked!' : 'Vitamin D3 unchecked');
                  }}
                  style={[
                    styles.dropPill,
                    {
                      backgroundColor: todayChecklist.vitD3Given ? theme.vegSoft : theme.surface,
                      borderColor: todayChecklist.vitD3Given ? theme.veg : theme.border,
                    },
                  ]}>
                  <AppIcon
                    name={todayChecklist.vitD3Given ? 'checkCircle' : 'sun'}
                    size={20}
                    color={todayChecklist.vitD3Given ? theme.vegText : theme.eggText}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <ThemedText type="smallBold">Vitamin D3</ThemedText>
                    <ThemedText type="caption" themeColor="textMuted">
                      Daily newborn drop
                    </ThemedText>
                  </View>
                </Pressable>

                {(age?.months ?? 0) >= 4 || todayChecklist.ironDropsGiven ? (
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: todayChecklist.ironDropsGiven }}
                  onPress={() => {
                    tapFeedback();
                    toggleDailyChecklist(todayKey, 'ironDropsGiven');
                    flash(!todayChecklist.ironDropsGiven ? 'Iron drops checked!' : 'Iron drops unchecked');
                  }}
                  style={[
                    styles.dropPill,
                    {
                      backgroundColor: todayChecklist.ironDropsGiven ? theme.primarySoft : theme.surface,
                      borderColor: todayChecklist.ironDropsGiven ? theme.primary : theme.border,
                    },
                  ]}>
                  <AppIcon
                    name={todayChecklist.ironDropsGiven ? 'checkCircle' : 'drop'}
                    size={20}
                    color={todayChecklist.ironDropsGiven ? theme.primaryText : theme.infoText}
                  />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <ThemedText type="smallBold">Iron Drops</ThemedText>
                    <ThemedText type="caption" themeColor="textMuted">
                      Often 4–6m+ or advised
                    </ThemedText>
                  </View>
                </Pressable>
                ) : null}
              </View>

              {/* Solid Meals Row */}
              {todayMeals.length > 0 || (age && age.months >= 6) ? (
                <Pressable accessibilityRole="button" onPress={() => router.push('/meals')}>
                  <Card tone="vegSoft" style={styles.compactRowCard}>
                    <View style={[styles.smallIconCircle, { backgroundColor: theme.surface }]}>
                      <AppIcon name="meals" size={18} color={theme.vegText} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <ThemedText type="smallBold">Solid Meals</ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        {todayMeals.length} today · ~{todayMealCals} kcal
                      </ThemedText>
                    </View>
                    <AppIcon name="chevronRight" size={18} color={theme.vegText} />
                  </Card>
                </Pressable>
              ) : null}

              {/* Recent 3 Feeds (Tappable to open History & Edit!) */}
              <View style={styles.rowBetween}>
                <ThemedText type="headline">Recent</ThemedText>
                <Pressable accessibilityRole="button" hitSlop={6} onPress={() => router.push('/history')}>
                  <ThemedText type="caption" style={{ color: theme.primaryText, fontWeight: '700' }}>
                    {t.fullHistory} →
                  </ThemedText>
                </Pressable>
              </View>

              {recentFeeds.length === 0 ? (
                <Card style={styles.emptyCard}>
                  <ThemedText type="small" themeColor="textSecondary">
                    No feeds yet — tap Log Feed above to start.
                  </ThemedText>
                </Card>
              ) : (
                <Card style={styles.recentCard}>
                  {recentFeeds.map((f, idx) => (
                    <Pressable
                      key={f.id}
                      accessibilityRole="button"
                      onPress={() => router.push('/history')}
                      style={[
                        styles.recentRow,
                        idx > 0
                          ? { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: Spacing.two + 2 }
                          : null,
                      ]}>
                      <Badge
                        label={f.type.toUpperCase()}
                        tone={f.type === 'breast' ? 'primary' : f.type === 'expressed' ? 'veg' : 'info'}
                      />
                      <ThemedText type="smallBold" style={{ flex: 1 }}>
                        {f.type === 'breast'
                          ? `L ${Math.round(f.leftSeconds / 60)}m · R ${Math.round(f.rightSeconds / 60)}m`
                          : f.volumeMl
                            ? formatVolume(f.volumeMl, settings.volumeUnit)
                            : '--'}
                      </ThemedText>
                      <ThemedText type="caption" themeColor="textMuted">
                        {formatTimeShort(f.startedAt)}
                      </ThemedText>
                      <AppIcon name="chevronRight" size={14} color={theme.textMuted} />
                    </Pressable>
                  ))}
                </Card>
              )}
            </Animated.View>
          ) : null}

          {/* WIDGETS */}
          {section === 'widgets' ? (
            <Animated.View entering={FadeInDown.duration(220)} style={styles.sectionStack}>
              <HomeWidgetBoard
                onOpenVaccines={() => setShowVaccines(true)}
                onOpenStudio={() => setShowWidgetStudio(true)}
                onToast={flash}
              />
            </Animated.View>
          ) : null}
        </View>
      </ScrollView>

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

function QuickTile({
  icon,
  title,
  value,
  sub,
  bg,
  accent,
  onPress,
}: {
  icon: AppIconName;
  title: string;
  value: string;
  sub: string;
  bg: string;
  accent: string;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        {
          backgroundColor: bg,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
      ]}>
      <View style={styles.tileTop}>
        <View style={[styles.tileIcon, { backgroundColor: theme.surface }]}>
          <AppIcon name={icon} size={19} color={accent} />
        </View>
        <ThemedText type="caption" style={{ color: accent, fontWeight: '700' }}>
          {title}
        </ThemedText>
      </View>
      <ThemedText type="section" numberOfLines={1} style={{ color: theme.text }}>
        {value}
      </ThemedText>
      <ThemedText type="caption" style={{ color: accent, fontWeight: '600' }} numberOfLines={1}>
        {sub}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: {
    padding: Spacing.four,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.four,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  headerIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    flex: 1,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  moonBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    gap: 2,
    minWidth: 58,
    minHeight: 48,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  liveDot: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
  },
  heroCard: {
    padding: Spacing.four,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
  },
  heroRight: {
    flex: 1,
    gap: 6,
  },
  tileGrid: {
    gap: Spacing.three,
  },
  tileRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  tile: {
    flex: 1,
    borderRadius: Radius.tile,
    borderCurve: 'continuous',
    padding: Spacing.four,
    gap: 6,
    minHeight: 122,
    justifyContent: 'space-between',
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tileIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inlineActionBtn: {
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 10,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  minusBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionStack: {
    gap: Spacing.three,
  },
  cheerCard: {
    paddingVertical: Spacing.three,
  },
  cheerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  smallIconCircle: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropPill: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1.5,
  },
  compactRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  recentCard: {
    gap: Spacing.two + 2,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 2,
    minHeight: 42,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: Spacing.four,
  },
});
