import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { FeedDonut } from '@/components/dashboard/feed-donut';
import { GrowthSparkline } from '@/components/dashboard/growth-sparkline';
import { NextFeedRing } from '@/components/dashboard/next-feed-ring';
import { TimingDotStrip } from '@/components/dashboard/timing-dot-strip';
import { WeeklyBarChart } from '@/components/dashboard/weekly-bar-chart';
import { AppTourModal } from '@/components/onboarding/app-tour-modal';
import { VaccineTrackerModal } from '@/components/vaccines/vaccine-tracker-modal';
import { HomeWidgetBoard, WidgetStudioModal } from '@/components/widgets/app-widgets';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ToastBanner } from '@/components/ui/toast-banner';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { getNextPriorityVaccines } from '@/data/indian-vaccines';
import { getFoodById } from '@/data/meal-plans';
import { getGreetingForHour, MOM_ENCOURAGEMENTS } from '@/data/mom-care';
import { useIsDarkMode, useTheme } from '@/hooks/use-theme';
import { useApp, useT } from '@/store/app-context';
import {
  buildSmartInsights,
  computeDailySeries,
  computeTodaySummary,
  sortLogsNewestFirst,
} from '@/utils/analytics';
import {
  formatDuration,
  formatTimeShort,
  formatVolume,
  getBabyAgeBreakdown,
  getStageForAgeMonths,
  toLocalDateKey,
} from '@/utils/baby-age';

export function HomeScreenBody() {
  const theme = useTheme();
  const isDark = useIsDarkMode();
  const router = useRouter();
  const t = useT();
  const {
    profile,
    feedLogs,
    diaperLogs,
    growthLogs,
    mealLogs,
    checklists,
    settings,
    activeTimer,
    vaccineRecords,
    addDiaperLog,
    toggleDailyChecklist,
    adjustMomWater,
    updateSettings,
  } = useApp();

  const [chartDays, setChartDays] = useState<7 | 14>(7);
  const [chartMetric, setChartMetric] = useState<'feedCount' | 'volumeMl' | 'nursingMins' | 'wetDiapers'>('feedCount');
  const [toast, setToast] = useState<string | null>(null);
  const [showSideHelp, setShowSideHelp] = useState(false);
  const [showDiaperHelp, setShowDiaperHelp] = useState(false);
  const [showVaccines, setShowVaccines] = useState(false);
  const [showWidgetStudio, setShowWidgetStudio] = useState(false);
  const [encourageIdx, setEncourageIdx] = useState(() => new Date().getDate() % MOM_ENCOURAGEMENTS.length);
  const [, setTick] = useState(0);

  const diaperEnabled = settings.diaperTrackingEnabled !== false;
  const vaccineEnabled = settings.vaccineTrackingEnabled !== false;
  const showAutoTour = !!profile && settings.hasCompletedTour !== true;

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  // Refresh elapsed feed clock every 30s so ring stays live
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(id);
  }, []);

  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const age = profile ? getBabyAgeBreakdown(profile.dob, now) : null;
  const stage = getStageForAgeMonths(age?.months ?? 0);
  const summary = computeTodaySummary(feedLogs, diaperLogs, profile, now);
  const series = computeDailySeries(feedLogs, diaperLogs, chartDays, now);
  const insights = buildSmartInsights(summary, feedLogs, diaperLogs, profile, now);
  const todayChecklist = checklists[todayKey] ?? {
    dateKey: todayKey,
    vitD3Given: false,
    ironDropsGiven: false,
    momWaterGlasses: 0,
    momMealTaken: false,
    momStretched: false,
    momRested: false,
  };
  const greeting = getGreetingForHour(now.getHours());
  const encouragement = MOM_ENCOURAGEMENTS[encourageIdx % MOM_ENCOURAGEMENTS.length];
  const momWater = todayChecklist.momWaterGlasses ?? 0;
  const momWaterPct = Math.min(100, Math.round((momWater / 8) * 100));
  const vitD3Label = `${settings.vitD3ReminderHour > 12 ? settings.vitD3ReminderHour - 12 : settings.vitD3ReminderHour}:${String(settings.vitD3ReminderMinute).padStart(2, '0')} ${settings.vitD3ReminderHour >= 12 ? 'PM' : 'AM'}`;
  const todayMeals = mealLogs.filter((m) => m.dateKey === todayKey);
  const todayMealCals = todayMeals.reduce(
    (sum, m) => sum + (getFoodById(m.foodId)?.nutrition.caloriesKcal ?? 0),
    0
  );
  const recentFeeds = sortLogsNewestFirst(feedLogs).slice(0, 3);
  const latestGrowth = growthLogs[growthLogs.length - 1] ?? null;
  const vaccineSummary = profile ? getNextPriorityVaccines(profile.dob, vaccineRecords, now) : null;
  const priorityVaccine =
    vaccineSummary?.overdue[0] ??
    vaccineSummary?.dueSoon[0] ??
    vaccineSummary?.nextMilestoneItems[0] ??
    null;
  const vaccineUrgent = (vaccineSummary?.overdue.length ?? 0) > 0;
  const vaccineDueSoon = (vaccineSummary?.dueSoon.length ?? 0) > 0;

  const handleQuickDiaper = (type: 'wet' | 'dirty') => {
    if (Platform.OS === 'ios') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    addDiaperLog(type);
    flash(type === 'wet' ? 'Wet diaper +1 logged!' : 'Dirty diaper +1 logged!');
  };

  const toggleNightMode = () => {
    updateSettings({ themeMode: isDark ? 'day' : 'night' });
  };

  const totalBreast = summary.leftSeconds + summary.rightSeconds;
  const leftShare = totalBreast > 0 ? Math.round((summary.leftSeconds / totalBreast) * 100) : 50;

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
          {/* Hero Baby Header */}
          <View style={styles.headerRow}>
            <View style={styles.heroLeft}>
              <ThemedText type="caption" themeColor="textMuted">
                {greeting.title.toUpperCase()} · {t.appName.toUpperCase()}
              </ThemedText>
              <ThemedText type="title" numberOfLines={1}>
                {profile?.name ?? 'Baby'}
              </ThemedText>
              <View style={styles.badgeRow}>
                <Badge label={age?.label ?? 'Newborn'} tone="primary" />
                <Badge label={stage.title} tone="veg" />
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isDark ? 'Switch to Day mode' : 'Switch to 3 AM Night mode'}
              onPress={toggleNightMode}
              style={[
                styles.themeBtn,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <AppIcon name={isDark ? 'sun' : 'moon'} size={19} color={isDark ? theme.egg : theme.textSecondary} />
              <ThemedText type="caption" themeColor="textSecondary">
                {isDark ? 'Day' : '3 AM'}
              </ThemedText>
            </Pressable>
          </View>

          {/* Active Live Timer Banner if running */}
          {activeTimer ? (
            <Animated.View entering={FadeInDown.duration(220)}>
              <Pressable accessibilityRole="button" onPress={() => router.push('/log')}>
                <Card tone="primarySoft" style={styles.liveBanner}>
                  <AppIcon name="play" size={18} color={theme.primary} />
                  <ThemedText type="smallBold" style={{ flex: 1 }}>
                    Nursing timer active ({activeTimer.activeSide === 'left' ? 'Left' : 'Right'} side · runs in background)
                  </ThemedText>
                  <Badge label="OPEN" tone="primary" />
                </Card>
              </Pressable>
            </Animated.View>
          ) : null}

          {/* Next Feed Status Card — Always First at the Top */}
          <Animated.View entering={FadeInDown.duration(260).delay(30)}>
            <Card elevated style={styles.nextFeedCard}>
              <View style={styles.nextFeedRow}>
                <NextFeedRing
                  minutesSinceLastFeed={summary.minutesSinceLastFeed}
                  targetIntervalMins={summary.targetIntervalMins}
                />
                <View style={styles.nextFeedBody}>
                  <ThemedText type="section">
                    {summary.lastFeed ? t.nextFeedStatus : 'Log Your First Feed'}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {summary.lastFeed
                      ? `Last: ${formatTimeShort(summary.lastFeed.startedAt)} · ${
                          summary.lastFeed.type === 'breast'
                            ? `Breast (${summary.lastFeed.lastSide ?? 'L/R'})`
                            : `${summary.lastFeed.type === 'expressed' ? 'Expressed' : 'Formula'} ${
                                summary.lastFeed.volumeMl
                                  ? formatVolume(summary.lastFeed.volumeMl, settings.volumeUnit)
                                  : ''
                              }`
                        }`
                      : 'Start the background timer or save formula/cup milk in one tap.'}
                  </ThemedText>
                  <View style={[styles.nextHintPill, { backgroundColor: theme.primarySoft }]}>
                    <AppIcon name="clock" size={13} color={theme.primary} />
                    <ThemedText type="caption" style={{ color: theme.primary, fontWeight: '600', flex: 1 }}>
                      Every {(summary.targetIntervalMins / 60).toFixed(1)}h · Start on {summary.recommendedSide === 'left' ? 'Left' : 'Right'} side
                    </ThemedText>
                  </View>
                  <View style={styles.ctaRow}>
                    <Button
                      title={t.logMilkFeed}
                      icon="plus"
                      size="sm"
                      onPress={() => router.push('/log')}
                      style={{ flex: 1 }}
                    />
                  </View>
                </View>
              </View>
            </Card>
          </Animated.View>

          {/* High-Priority Vaccine Due Alert Banner */}
          {vaccineEnabled && priorityVaccine ? (
            <Animated.View entering={FadeInDown.duration(260).delay(55)}>
              <Pressable accessibilityRole="button" onPress={() => setShowVaccines(true)}>
                <Card
                  tone={vaccineUrgent ? 'dangerSoft' : vaccineDueSoon ? 'eggSoft' : 'infoSoft'}
                  style={styles.vaccineBanner}>
                  <View style={styles.rowBetween}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                      <AppIcon
                        name="shield"
                        size={19}
                        color={vaccineUrgent ? theme.danger : vaccineDueSoon ? theme.egg : theme.info}
                      />
                      <ThemedText type="smallBold" style={{ flex: 1 }}>
                        {vaccineUrgent
                          ? `High Priority: ${vaccineSummary?.overdue.length} vaccine(s) overdue`
                          : vaccineDueSoon
                            ? `Upcoming Vaccine Due Soon (${priorityVaccine.item.stageLabel})`
                            : `Next Vaccine · ${priorityVaccine.item.stageLabel}`}
                      </ThemedText>
                    </View>
                    <Badge
                      label={vaccineUrgent ? 'OVERDUE' : vaccineDueSoon ? 'DUE SOON' : priorityVaccine.dueDateKey}
                      tone={vaccineUrgent ? 'danger' : vaccineDueSoon ? 'egg' : 'info'}
                    />
                  </View>
                  <ThemedText type="caption" themeColor="textSecondary">
                    {priorityVaccine.item.name} · Target date {priorityVaccine.dueDateKey} · {vaccineSummary?.completedCount}/{vaccineSummary?.totalCount} logged
                  </ThemedText>
                  <ThemedText
                    type="caption"
                    style={{
                      color: vaccineUrgent ? theme.danger : vaccineDueSoon ? theme.egg : theme.info,
                      fontWeight: '700',
                    }}>
                    Tap to open Indian pediatrician (IAP) schedule & log doses →
                  </ThemedText>
                </Card>
              </Pressable>
            </Animated.View>
          ) : null}

          {/* Customizable Live App Widgets (Small, Medium & Large) */}
          <HomeWidgetBoard
            onOpenVaccines={() => setShowVaccines(true)}
            onOpenStudio={() => setShowWidgetStudio(true)}
            onToast={flash}
          />

          {/* Daily Mom Encouragement & Comfort Card */}
          <Animated.View entering={FadeInDown.duration(260).delay(70)}>
            <Card tone="primarySoft" style={styles.comfortCard}>
              <View style={styles.rowBetween}>
                <View style={styles.comfortHead}>
                  <View style={[styles.comfortIcon, { backgroundColor: theme.surface }]}>
                    <AppIcon name={greeting.icon} size={18} color={theme.primary} />
                  </View>
                  <View style={{ flex: 1, gap: 1 }}>
                    <ThemedText type="smallBold" style={{ color: theme.primary }}>
                      {greeting.title} — note for you
                    </ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {greeting.subtitle}
                    </ThemedText>
                  </View>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Show next encouragement"
                  hitSlop={8}
                  onPress={() => setEncourageIdx((i) => (i + 1) % MOM_ENCOURAGEMENTS.length)}
                  style={[styles.refreshBtn, { backgroundColor: theme.surface }]}>
                  <AppIcon name="refresh" size={16} color={theme.primary} />
                </Pressable>
              </View>
              <ThemedText type="headline" style={{ lineHeight: 23 }}>
                “{encouragement.text}”
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                Gentle tip: {encouragement.tip}
              </ThemedText>
            </Card>
          </Animated.View>

          {/* Today KPI Grid */}
          <View style={styles.kpiGrid}>
            <Card style={styles.kpiCard}>
              <View style={styles.kpiHead}>
                <AppIcon name="log" size={16} color={theme.primary} />
                <ThemedText type="caption" themeColor="textMuted">
                  {t.feedsToday}
                </ThemedText>
              </View>
              <ThemedText type="metric">{summary.feedCount}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {summary.avgIntervalMins
                  ? `Avg gap ${(summary.avgIntervalMins / 60).toFixed(1)}h`
                  : 'Keep tracking'}
              </ThemedText>
            </Card>

            <Card style={styles.kpiCard}>
              <View style={styles.kpiHead}>
                <AppIcon name="clock" size={16} color={theme.veg} />
                <ThemedText type="caption" themeColor="textMuted">
                  {t.milkAndTime}
                </ThemedText>
              </View>
              <ThemedText type="metric" numberOfLines={1}>
                {summary.volumeMl > 0
                  ? formatVolume(summary.volumeMl, settings.volumeUnit)
                  : `${Math.round(summary.nursingSeconds / 60)}m`}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
                {summary.nursingSeconds > 0
                  ? `Nursed ${formatDuration(summary.nursingSeconds)}`
                  : 'No nursing min'}
              </ThemedText>
            </Card>
          </View>

          {/* L/R Balance + Plain-Language Guide */}
          <Card style={styles.sectionCard}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <ThemedText type="headline">{t.lrBalance}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  Alternating sides keeps milk supply balanced & comfortable
                </ThemedText>
              </View>
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setShowSideHelp((v) => !v)}
                style={[styles.helpToggle, { backgroundColor: showSideHelp ? theme.primarySoft : theme.backgroundElement }]}>
                <AppIcon name="info" size={14} color={showSideHelp ? theme.primary : theme.textSecondary} />
                <ThemedText type="caption" style={{ color: showSideHelp ? theme.primary : theme.textSecondary, fontWeight: '600' }}>
                  Why?
                </ThemedText>
              </Pressable>
            </View>

            {showSideHelp ? (
              <View style={[styles.explainBox, { backgroundColor: theme.primarySoft }]}>
                <ThemedText type="caption" style={{ color: theme.text }}>
                  Starting the next feed on the opposite breast prevents fullness on one side and helps your baby get both watery foremilk and rich creamy hindmilk. If you only use formula or expressed milk, you can skip this bar.
                </ThemedText>
              </View>
            ) : null}

            <View style={styles.sideLabelsRow}>
              <ThemedText type="smallBold" style={{ color: theme.primary }}>
                Left · {Math.round(summary.leftSeconds / 60)} min
              </ThemedText>
              <ThemedText type="smallBold" themeColor="textSecondary">
                Right · {Math.round(summary.rightSeconds / 60)} min
              </ThemedText>
            </View>
            <View style={[styles.balanceTrack, { backgroundColor: theme.backgroundElement }]}>
              <View
                style={{
                  width: `${leftShare}%`,
                  backgroundColor: theme.primary,
                  height: '100%',
                  borderRadius: Radius.full,
                }}
              />
            </View>

            {diaperEnabled ? (
              <View style={styles.diaperSection}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <ThemedText type="smallBold">Wet & Dirty Diapers (Today)</ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      Best way to check baby is drinking enough milk
                    </ThemedText>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => setShowDiaperHelp((v) => !v)}
                    style={[styles.helpToggle, { backgroundColor: showDiaperHelp ? theme.infoSoft : theme.backgroundElement }]}>
                    <AppIcon name="info" size={14} color={showDiaperHelp ? theme.info : theme.textSecondary} />
                    <ThemedText type="caption" style={{ color: showDiaperHelp ? theme.info : theme.textSecondary, fontWeight: '600' }}>
                      Guide
                    </ThemedText>
                  </Pressable>
                </View>

                {showDiaperHelp ? (
                  <View style={[styles.explainBox, { backgroundColor: theme.infoSoft }]}>
                    <ThemedText type="caption" style={{ color: theme.text }}>
                      <ThemedText type="caption" style={{ fontWeight: '700' }}>Wet (Pee):</ThemedText> Hydration sign — aim for 6+ heavy wet diapers every 24h after baby is 6 days old.{'\n'}
                      <ThemedText type="caption" style={{ fontWeight: '700' }}>Dirty (Poop):</ThemedText> Digestion sign — varies widely from several times a day to once every few days.
                    </ThemedText>
                  </View>
                ) : null}

                <View style={styles.diaperRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Log wet pee diaper"
                    onPress={() => handleQuickDiaper('wet')}
                    style={({ pressed }) => [
                      styles.diaperBtn,
                      { backgroundColor: theme.infoSoft, opacity: pressed ? 0.75 : 1 },
                    ]}>
                    <AppIcon name="water" size={18} color={theme.info} />
                    <View style={{ flex: 1 }}>
                      <ThemedText type="smallBold" style={{ color: theme.info }}>
                        Wet (Pee) +1
                      </ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        {summary.wetDiapers} today
                      </ThemedText>
                    </View>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Log dirty poop diaper"
                    onPress={() => handleQuickDiaper('dirty')}
                    style={({ pressed }) => [
                      styles.diaperBtn,
                      { backgroundColor: theme.eggSoft, opacity: pressed ? 0.75 : 1 },
                    ]}>
                    <AppIcon name="drop" size={18} color={theme.egg} />
                    <View style={{ flex: 1 }}>
                      <ThemedText type="smallBold" style={{ color: theme.egg }}>
                        Dirty (Poop) +1
                      </ThemedText>
                      <ThemedText type="caption" themeColor="textSecondary">
                        {summary.dirtyDiapers} today
                      </ThemedText>
                    </View>
                  </Pressable>
                </View>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/guide/how-to-change-diaper')}
                  style={[styles.guideLinkRow, { borderColor: theme.border, backgroundColor: theme.backgroundElement }]}>
                  <AppIcon name="book" size={15} color={theme.info} />
                  <ThemedText type="caption" style={{ flex: 1, color: theme.info, fontWeight: '600' }}>
                    How to change a diaper & expected counts by age
                  </ThemedText>
                  <AppIcon name="chevronRight" size={15} color={theme.info} />
                </Pressable>
              </View>
            ) : null}
          </Card>

          {/* Daily Supplements & Mom Hydration Checklist */}
          <Card style={styles.sectionCard}>
            <View style={styles.rowBetween}>
              <ThemedText type="headline">{t.todayDrops}</ThemedText>
              {settings.feedRemindersEnabled ? <Badge label="Reminders ON" tone="info" /> : null}
            </View>
            <View style={styles.chipRow}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: todayChecklist.vitD3Given }}
                onPress={() => toggleDailyChecklist(todayKey, 'vitD3Given')}
                style={[
                  styles.checkPill,
                  {
                    backgroundColor: todayChecklist.vitD3Given ? theme.vegSoft : theme.backgroundElement,
                    borderColor: todayChecklist.vitD3Given ? theme.veg : theme.border,
                  },
                ]}>
                <AppIcon
                  name={todayChecklist.vitD3Given ? 'checkCircle' : 'sun'}
                  size={18}
                  color={todayChecklist.vitD3Given ? theme.veg : theme.textMuted}
                />
                <ThemedText type="smallBold">Vitamin D3 Drop</ThemedText>
              </Pressable>

              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: todayChecklist.ironDropsGiven }}
                onPress={() => toggleDailyChecklist(todayKey, 'ironDropsGiven')}
                style={[
                  styles.checkPill,
                  {
                    backgroundColor: todayChecklist.ironDropsGiven ? theme.primarySoft : theme.backgroundElement,
                    borderColor: todayChecklist.ironDropsGiven ? theme.primary : theme.border,
                  },
                ]}>
                <AppIcon
                  name={todayChecklist.ironDropsGiven ? 'checkCircle' : 'heart'}
                  size={18}
                  color={todayChecklist.ironDropsGiven ? theme.primary : theme.textMuted}
                />
                <ThemedText type="smallBold">Doctor-advised Iron</ThemedText>
              </Pressable>
            </View>

            <View style={[styles.waterBar, { backgroundColor: theme.infoSoft }]}>
              <View style={styles.waterTop}>
                <AppIcon name="water" size={18} color={theme.info} />
                <View style={{ flex: 1 }}>
                  <ThemedText type="smallBold" style={{ color: theme.info }}>
                    Mom’s Water: {momWater} / 8 glasses
                  </ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    {momWater >= 8 ? 'Lovely job staying hydrated today!' : 'Keep a glass close during every feed'}
                  </ThemedText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove water glass"
                  onPress={() => adjustMomWater(todayKey, -1)}
                  style={[styles.waterBtn, { backgroundColor: theme.surface }]}>
                  <ThemedText type="headline">−</ThemedText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Add water glass"
                  onPress={() => adjustMomWater(todayKey, 1)}
                  style={[styles.waterBtn, { backgroundColor: theme.info }]}>
                  <ThemedText type="headline" style={{ color: theme.onTint }}>+</ThemedText>
                </Pressable>
              </View>
              <View style={[styles.waterTrack, { backgroundColor: theme.surface }]}>
                <View style={{ width: `${momWaterPct}%`, height: '100%', backgroundColor: theme.info, borderRadius: Radius.full }} />
              </View>
            </View>

            <View style={styles.chipRow}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: !!todayChecklist.momMealTaken }}
                onPress={() => toggleDailyChecklist(todayKey, 'momMealTaken')}
                style={[
                  styles.checkPill,
                  {
                    backgroundColor: todayChecklist.momMealTaken ? theme.vegSoft : theme.backgroundElement,
                    borderColor: todayChecklist.momMealTaken ? theme.veg : theme.border,
                  },
                ]}>
                <AppIcon
                  name={todayChecklist.momMealTaken ? 'checkCircle' : 'mealsOutline'}
                  size={17}
                  color={todayChecklist.momMealTaken ? theme.veg : theme.textMuted}
                />
                <ThemedText type="smallBold">Warm meal</ThemedText>
              </Pressable>

              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: !!todayChecklist.momStretched }}
                onPress={() => toggleDailyChecklist(todayKey, 'momStretched')}
                style={[
                  styles.checkPill,
                  {
                    backgroundColor: todayChecklist.momStretched ? theme.eggSoft : theme.backgroundElement,
                    borderColor: todayChecklist.momStretched ? theme.egg : theme.border,
                  },
                ]}>
                <AppIcon
                  name={todayChecklist.momStretched ? 'checkCircle' : 'heart'}
                  size={17}
                  color={todayChecklist.momStretched ? theme.egg : theme.textMuted}
                />
                <ThemedText type="smallBold">5-min stretch</ThemedText>
              </Pressable>

              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: !!todayChecklist.momRested }}
                onPress={() => toggleDailyChecklist(todayKey, 'momRested')}
                style={[
                  styles.checkPill,
                  {
                    backgroundColor: todayChecklist.momRested ? theme.infoSoft : theme.backgroundElement,
                    borderColor: todayChecklist.momRested ? theme.info : theme.border,
                  },
                ]}>
                <AppIcon
                  name={todayChecklist.momRested ? 'checkCircle' : 'moon'}
                  size={17}
                  color={todayChecklist.momRested ? theme.info : theme.textMuted}
                />
                <ThemedText type="smallBold">Quiet rest</ThemedText>
              </Pressable>
            </View>

            {/* Gentle Reminders Strip */}
            <View style={[styles.reminderStrip, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
              <AppIcon name="bell" size={16} color={theme.primary} />
              <ThemedText type="caption" themeColor="textSecondary" style={{ flex: 1 }}>
                Feed cue: {settings.feedRemindersEnabled ? 'ON' : 'Off'} · Vitamin D3: {settings.vitD3ReminderEnabled ? vitD3Label : 'Off'}
              </ThemedText>
              <Pressable accessibilityRole="button" onPress={() => router.push('/profile')}>
                <ThemedText type="caption" style={{ color: theme.primary, fontWeight: '700' }}>
                  Manage
                </ThemedText>
              </Pressable>
            </View>
          </Card>

          {todayMeals.length > 0 || (age && age.months >= 6) ? (
            <Card tone="vegSoft" style={styles.sectionCard}>
              <View style={styles.rowBetween}>
                <View style={{ gap: 2 }}>
                  <ThemedText type="headline">Today’s Solid Meals</ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    {todayMeals.length} meal{todayMeals.length === 1 ? '' : 's'} logged · ~{todayMealCals} kcal from solids
                  </ThemedText>
                </View>
                <Button title="Plan" size="sm" variant="veg" onPress={() => router.push('/meals')} />
              </View>
            </Card>
          ) : null}

          {/* Smart On-Device Insights */}
          <View style={styles.group}>
            <ThemedText type="section">{t.smartInsights}</ThemedText>
            {insights.map((ins) => (
              <Card
                key={ins.id}
                tone={ins.tone === 'good' ? 'vegSoft' : ins.tone === 'gentle' ? 'eggSoft' : 'infoSoft'}
                style={styles.insightCard}>
                <AppIcon
                  name={ins.tone === 'good' ? 'checkCircle' : ins.tone === 'gentle' ? 'warning' : 'info'}
                  size={19}
                  color={ins.tone === 'good' ? theme.veg : ins.tone === 'gentle' ? theme.egg : theme.info}
                />
                <View style={styles.insightBody}>
                  <ThemedText type="smallBold">{ins.title}</ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    {ins.body}
                  </ThemedText>
                </View>
              </Card>
            ))}
          </View>

          {/* 7-day / 14-day Feeding Analysis Chart */}
          <Card style={styles.sectionCard}>
            <View style={styles.rowBetween}>
              <ThemedText type="headline">{t.feedingTrend}</ThemedText>
              <View style={styles.smallChips}>
                <Chip label="7d" selected={chartDays === 7} onPress={() => setChartDays(7)} />
                <Chip label="14d" selected={chartDays === 14} onPress={() => setChartDays(14)} />
              </View>
            </View>

            <View style={styles.smallChips}>
              <Chip label="Feeds" selected={chartMetric === 'feedCount'} onPress={() => setChartMetric('feedCount')} />
              <Chip label="Volume" selected={chartMetric === 'volumeMl'} onPress={() => setChartMetric('volumeMl')} />
              <Chip label="Nursing" selected={chartMetric === 'nursingMins'} onPress={() => setChartMetric('nursingMins')} />
              <Chip label="Wet Diapers" selected={chartMetric === 'wetDiapers'} onPress={() => setChartMetric('wetDiapers')} tone="veg" />
            </View>

            <WeeklyBarChart
              data={series}
              metric={chartMetric}
              unitLabel={
                chartMetric === 'volumeMl'
                  ? 'ml'
                  : chartMetric === 'nursingMins'
                    ? 'min'
                    : chartMetric === 'wetDiapers'
                      ? 'diapers'
                      : 'feeds'
              }
            />
          </Card>

          {/* 24-Hour Feed Timing Pattern */}
          <Card style={styles.sectionCard}>
            <View style={styles.rowBetween}>
              <ThemedText type="headline">{t.todayRhythm}</ThemedText>
              <Pressable accessibilityRole="button" onPress={() => router.push('/history')}>
                <ThemedText type="linkPrimary">{t.fullHistory}</ThemedText>
              </Pressable>
            </View>
            <TimingDotStrip points={summary.todayHours} />
          </Card>

          {/* Feed Type Breakdown */}
          <Card style={styles.sectionCard}>
            <ThemedText type="headline">{t.feedMixToday}</ThemedText>
            <FeedDonut
              breast={summary.typeCounts.breast}
              expressed={summary.typeCounts.expressed}
              formula={summary.typeCounts.formula}
            />
          </Card>

          {/* Growth Snapshot */}
          <Card style={styles.sectionCard}>
            <View style={styles.rowBetween}>
              <View>
                <ThemedText type="headline">{t.growthSnapshot}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {latestGrowth
                    ? `Latest: ${latestGrowth.weightKg.toFixed(2)} kg${latestGrowth.lengthCm ? ` · ${latestGrowth.lengthCm} cm` : ''}`
                    : 'Track weight, length & head circumference'}
                </ThemedText>
              </View>
              <Pressable accessibilityRole="button" onPress={() => router.push('/growth')}>
                <ThemedText type="linkPrimary">{t.open}</ThemedText>
              </Pressable>
            </View>
            <GrowthSparkline entries={growthLogs.slice(-6)} height={100} />
          </Card>

          {/* Recent Activity */}
          {recentFeeds.length > 0 ? (
            <Card style={styles.sectionCard}>
              <View style={styles.rowBetween}>
                <ThemedText type="headline">{t.recentActivity}</ThemedText>
                <Pressable accessibilityRole="button" onPress={() => router.push('/history')}>
                  <ThemedText type="linkPrimary">Edit / All</ThemedText>
                </Pressable>
              </View>
              {recentFeeds.map((f) => (
                <View key={f.id} style={[styles.recentRow, { borderTopColor: theme.border }]}>
                  <Badge
                    label={f.type.toUpperCase()}
                    tone={f.type === 'breast' ? 'primary' : f.type === 'expressed' ? 'veg' : 'info'}
                  />
                  <ThemedText type="smallBold" style={{ flex: 1 }}>
                    {f.type === 'breast'
                      ? `L ${Math.round(f.leftSeconds / 60)}m · R ${Math.round(f.rightSeconds / 60)}m`
                      : `${f.volumeMl ? formatVolume(f.volumeMl, settings.volumeUnit) : '--'} (${f.utensil.replace('_', '-')})`}
                  </ThemedText>
                  <ThemedText type="caption" themeColor="textMuted">
                    {formatTimeShort(f.startedAt)}
                  </ThemedText>
                </View>
              ))}
            </Card>
          ) : null}

          {/* Quick Shortcuts */}
          <View style={styles.shortcutsRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/meals')}
              style={[styles.shortcutTile, { backgroundColor: theme.vegSoft }]}>
              <AppIcon name="meals" size={20} color={theme.veg} />
              <ThemedText type="smallBold" style={{ color: theme.veg }}>
                {stage.shortLabel} Meal Plan
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                Veg & Non-Veg
              </ThemedText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/chat')}
              style={[styles.shortcutTile, { backgroundColor: theme.primarySoft }]}>
              <AppIcon name="sparkles" size={20} color={theme.primary} />
              <ThemedText type="smallBold" style={{ color: theme.primary }}>
                {t.aiTitle}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                Gemini AI helper
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </ScrollView>
      <ToastBanner message={toast} onDismiss={() => setToast(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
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
  nextHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    borderCurve: 'continuous',
  },
  helpToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  explainBox: {
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  sideLabelsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  diaperSection: {
    gap: Spacing.two + 2,
    paddingTop: Spacing.two,
  },
  guideLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  comfortCard: {
    gap: Spacing.two + 2,
  },
  vaccineBanner: {
    gap: 6,
  },
  comfortHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 2,
    flex: 1,
  },
  comfortIcon: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  heroLeft: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: 4,
  },
  themeBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: 2,
    minWidth: 56,
  },
  liveBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  nextFeedCard: {
    padding: Spacing.four,
  },
  nextFeedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
  },
  nextFeedBody: {
    flex: 1,
    gap: 6,
  },
  ctaRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  kpiCard: {
    flex: 1,
    gap: 4,
  },
  kpiHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionCard: {
    gap: Spacing.three,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  balanceTrack: {
    height: 10,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  diaperRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  diaperBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    minHeight: 54,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  checkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  waterBar: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  waterTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  waterTrack: {
    height: 7,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  waterBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: 1,
  },
  group: {
    gap: Spacing.two,
  },
  insightCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  insightBody: {
    flex: 1,
    gap: 2,
  },
  smallChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  shortcutTile: {
    flex: 1,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    padding: Spacing.four,
    gap: 4,
  },
});
