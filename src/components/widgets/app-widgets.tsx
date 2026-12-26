import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { GrowthSparkline } from '@/components/dashboard/growth-sparkline';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ToastBanner } from '@/components/ui/toast-banner';
import { MaxContentWidth, Radius, Shadows, Spacing } from '@/constants/theme';
import { getNextPriorityVaccines } from '@/data/indian-vaccines';
import { getFoodById } from '@/data/meal-plans';
import { useIsDarkMode, useTheme } from '@/hooks/use-theme';
import { DEFAULT_WIDGET_PREFS } from '@/services/storage';
import { useApp } from '@/store/app-context';
import type { WidgetId, WidgetPreference, WidgetSize } from '@/types/models';
import { computeTodaySummary } from '@/utils/analytics';
import {
  formatTimerClock,
  formatVolume,
  getBabyAgeBreakdown,
  toLocalDateKey,
} from '@/utils/baby-age';

const WIDGET_META: Record<
  WidgetId,
  { title: string; subtitle: string; icon: AppIconName; sizes: WidgetSize[] }
> = {
  vaccines: {
    title: 'Vaccines & Due Dates',
    subtitle: 'High-priority IAP immunization alerts',
    icon: 'shield',
    sizes: ['small', 'medium', 'large'],
  },
  next_feed: {
    title: 'Next Feed Status',
    subtitle: 'Countdown & suggested start side',
    icon: 'clock',
    sizes: ['small', 'medium', 'large'],
  },
  nursing_timer: {
    title: 'Live Nursing Timer',
    subtitle: 'Quick timer status & resume button',
    icon: 'play',
    sizes: ['small', 'medium'],
  },
  milk_balance: {
    title: 'Milk & L/R Balance',
    subtitle: 'Today’s feeds, volume & side share',
    icon: 'log',
    sizes: ['small', 'medium', 'large'],
  },
  diapers: {
    title: 'Diaper Counter',
    subtitle: 'Wet (pee) & dirty (poop) quick +1',
    icon: 'water',
    sizes: ['small', 'medium'],
  },
  mom_care: {
    title: 'Mom Water & Drops',
    subtitle: 'Hydration progress & daily D3',
    icon: 'heart',
    sizes: ['small', 'medium'],
  },
  meals: {
    title: 'Solid Meals Today',
    subtitle: 'Logged dishes, calories & meal plan link',
    icon: 'meals',
    sizes: ['medium', 'large'],
  },
  growth: {
    title: 'Growth Snapshot',
    subtitle: 'Latest weight & trend sparkline',
    icon: 'scale',
    sizes: ['medium', 'large'],
  },
};

export function useResolvedWidgetPrefs(): WidgetPreference[] {
  const { settings, profile } = useApp();
  const saved = settings.widgetPrefs;
  if (!Array.isArray(saved) || saved.length === 0) {
    const months = profile ? getBabyAgeBreakdown(profile.dob).months : 0;
    if (months < 6) {
      return DEFAULT_WIDGET_PREFS.map((def) =>
        def.id === 'nursing_timer' ? { ...def, enabled: true } : def
      );
    }
    return DEFAULT_WIDGET_PREFS;
  }
  const map = new Map(
    saved
      .filter(
        (p): p is WidgetPreference =>
          !!p &&
          typeof p === 'object' &&
          typeof p.id === 'string' &&
          typeof p.enabled === 'boolean' &&
          typeof p.size === 'string'
      )
      .map((p) => [p.id, p])
  );
  return DEFAULT_WIDGET_PREFS.map((def) => map.get(def.id) ?? def);
}

export function HomeWidgetBoard({
  onOpenVaccines,
  onOpenStudio,
  onToast,
}: {
  onOpenVaccines: () => void;
  onOpenStudio: () => void;
  onToast: (msg: string, undo?: () => void) => void;
}) {
  const theme = useTheme();
  const { settings } = useApp();
  const prefs = useResolvedWidgetPrefs();

  const activePrefs = prefs.filter((p) => {
    if (!p.enabled) return false;
    if (p.id === 'diapers' && settings.diaperTrackingEnabled === false) return false;
    if (p.id === 'vaccines' && settings.vaccineTrackingEnabled === false) return false;
    return true;
  });

  const rows: WidgetPreference[][] = [];
  let pendingSmall: WidgetPreference[] = [];
  for (const item of activePrefs) {
    if (item.size === 'small') {
      pendingSmall.push(item);
      if (pendingSmall.length === 2) {
        rows.push(pendingSmall);
        pendingSmall = [];
      }
    } else {
      if (pendingSmall.length > 0) {
        rows.push(pendingSmall);
        pendingSmall = [];
      }
      rows.push([item]);
    }
  }
  if (pendingSmall.length > 0) {
    rows.push(pendingSmall);
  }

  return (
    <View style={styles.board}>
      <View style={styles.boardHeader}>
        <View style={{ flex: 1 }}>
          <ThemedText type="section">Live App Widgets</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            At-a-glance cards in Small, Medium & Large sizes
          </ThemedText>
        </View>
        <Button
          title="Customize"
          variant="secondary"
          size="sm"
          icon="settings"
          onPress={onOpenStudio}
        />
      </View>

      {rows.length === 0 ? (
        <Card tone="subtle" style={styles.emptyCard}>
          <ThemedText type="small" themeColor="textSecondary">
            All widgets are hidden right now.
          </ThemedText>
          <Button title="Pick Widgets" size="sm" onPress={onOpenStudio} />
        </Card>
      ) : (
        rows.map((row, idx) => (
          <View
            key={row.map((r) => r.id).join('_') + '_' + idx}
            style={row.length === 2 || row[0]?.size === 'small' ? styles.smallRow : styles.fullRow}>
            {row.map((item) => (
              <View
                key={item.id}
                style={item.size === 'small' ? styles.smallSlot : styles.fullSlot}>
                <WidgetCard
                  id={item.id}
                  size={item.size}
                  onOpenVaccines={onOpenVaccines}
                  onToast={onToast}
                />
              </View>
            ))}
            {row.length === 1 && row[0]?.size === 'small' ? (
              <Pressable
                accessibilityRole="button"
                onPress={onOpenStudio}
                style={[
                  styles.smallSlot,
                  styles.addSlot,
                  { borderColor: theme.inputBorder, backgroundColor: theme.backgroundElement },
                ]}>
                <AppIcon name="plus" size={20} color={theme.textMuted} />
                <ThemedText type="caption" themeColor="textMuted">
                  Add widget
                </ThemedText>
              </Pressable>
            ) : null}
          </View>
        ))
      )}
    </View>
  );
}

export function WidgetCard({
  id,
  size,
  previewMode = false,
  onOpenVaccines,
  onToast,
}: {
  id: WidgetId;
  size: WidgetSize;
  previewMode?: boolean;
  onOpenVaccines?: () => void;
  onToast?: (msg: string, undo?: () => void) => void;
}) {
  const theme = useTheme();
  const isDark = useIsDarkMode();
  const router = useRouter();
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
    deleteDiaperLog,
    adjustMomWater,
    toggleDailyChecklist,
  } = useApp();

  const [, setTick] = useState(0);
  useEffect(() => {
    if (id !== 'nursing_timer' || !activeTimer?.isRunning) return;
    const iv = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(iv);
  }, [id, activeTimer?.isRunning]);

  const now = new Date();
  const todayKey = toLocalDateKey(now);
  const summary = computeTodaySummary(feedLogs, diaperLogs, profile, now);
  const vaccineSummary = profile ? getNextPriorityVaccines(profile.dob, vaccineRecords, now) : null;
  const ageDays = profile ? getBabyAgeBreakdown(profile.dob, now).totalDays : 99;
  const checklist = checklists[todayKey];
  const momWater = checklist?.momWaterGlasses ?? 0;
  const todayMeals = mealLogs.filter((m) => m.dateKey === todayKey);
  const todayMealCals = todayMeals.reduce(
    (s, m) => s + (getFoodById(m.foodId)?.nutrition.caloriesKcal ?? 0),
    0
  );
  const latestGrowth = growthLogs[growthLogs.length - 1] ?? null;

  const isSmall = size === 'small';
  const isLarge = size === 'large';

  const nextDue =
    vaccineSummary?.overdue[0] ??
    vaccineSummary?.dueSoon[0] ??
    vaccineSummary?.nextMilestoneItems[0] ??
    null;
  const vacUrgent = (vaccineSummary?.overdue.length ?? 0) > 0;
  const vacDueSoon = (vaccineSummary?.dueSoon.length ?? 0) > 0;
  const isBirthConfirmOnly =
    !vacUrgent && vacDueSoon && ageDays < 30 && nextDue?.item.stageLabel === 'At Birth';

  const timerElapsed = activeTimer
    ? activeTimer.leftAccumulatedSeconds +
      activeTimer.rightAccumulatedSeconds +
      (activeTimer.isRunning && activeTimer.segmentStartedAt
        ? Math.max(0, Math.floor((Date.now() - activeTimer.segmentStartedAt) / 1000))
        : 0)
    : 0;

  const totalBreast = summary.leftSeconds + summary.rightSeconds;
  const leftShare = totalBreast > 0 ? Math.round((summary.leftSeconds / totalBreast) * 100) : 50;

  const shell = [
    styles.widgetShell,
    {
      backgroundColor: theme.surface,
      borderColor: id === 'vaccines' && vacUrgent ? theme.danger : theme.border,
      boxShadow: isDark ? Shadows.none : Shadows.card,
      minHeight: isSmall ? 128 : isLarge ? 168 : 88,
    },
  ];

  const guardPress = (fn?: () => void) => {
    if (previewMode) return;
    fn?.();
  };

  if (id === 'vaccines') {
    const toneBg = vacUrgent
      ? theme.dangerSoft
      : isBirthConfirmOnly
        ? theme.infoSoft
        : vacDueSoon
          ? theme.eggSoft
          : theme.lavenderSoft;
    const toneFg = vacUrgent
      ? theme.dangerText
      : isBirthConfirmOnly
        ? theme.infoText
        : vacDueSoon
          ? theme.eggText
          : theme.lavenderText;
    return (
      <Pressable accessibilityRole="button" onPress={() => guardPress(onOpenVaccines)} style={shell}>
        <View style={styles.wTop}>
          <View style={[styles.wIcon, { backgroundColor: toneBg }]}>
            <AppIcon name="shield" size={16} color={toneFg} />
          </View>
          <Badge
            label={
              vacUrgent
                ? 'OVERDUE'
                : isBirthConfirmOnly
                  ? 'BIRTH'
                  : vacDueSoon
                    ? 'DUE SOON'
                    : 'IAP'
            }
            tone={vacUrgent ? 'danger' : isBirthConfirmOnly ? 'info' : vacDueSoon ? 'egg' : 'lavender'}
          />
        </View>
        {isSmall ? (
          <View style={{ gap: 2 }}>
            <ThemedText type="headline" numberOfLines={1}>
              {nextDue ? nextDue.item.shortName : 'All Done'}
            </ThemedText>
            <ThemedText type="caption" style={{ color: toneFg, fontWeight: '600' }} numberOfLines={1}>
              {isBirthConfirmOnly
                ? 'Confirm hospital'
                : nextDue
                  ? nextDue.dueDateKey
                  : `${vaccineSummary?.completedCount ?? 0} logged`}
            </ThemedText>
          </View>
        ) : (
          <View style={{ gap: 4 }}>
            <View style={styles.rowBetween}>
              <ThemedText type="headline" style={{ flex: 1 }}>
                {nextDue ? `${nextDue.item.stageLabel}: ${nextDue.item.shortName}` : 'All vaccines logged'}
              </ThemedText>
              <ThemedText type="caption" style={{ color: toneFg, fontWeight: '700' }}>
                {vaccineSummary?.completedCount ?? 0}/{vaccineSummary?.totalCount ?? 0}
              </ThemedText>
            </View>
            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={isLarge ? 3 : 1}>
              {isBirthConfirmOnly
                ? 'Check hospital discharge card to confirm birth shots.'
                : nextDue
                  ? `Due ${nextDue.dueDateKey} · ${nextDue.item.protectsAgainst}`
                  : 'Tap to review your full Indian pediatrician schedule.'}
            </ThemedText>
            {isLarge && nextDue ? (
              <View style={[styles.wPillBox, { backgroundColor: toneBg }]}>
                <ThemedText type="caption" style={{ color: toneFg }}>
                  {nextDue.item.importance}
                </ThemedText>
              </View>
            ) : null}
          </View>
        )}
      </Pressable>
    );
  }

  if (id === 'next_feed') {
    const minsLeft = Math.max(0, summary.targetIntervalMins - (summary.minutesSinceLastFeed ?? 0));
    const statusLabel =
      summary.minutesSinceLastFeed === null
        ? 'Log first'
        : minsLeft === 0
          ? 'Due now'
          : `Due in ${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m`;
    return (
      <Pressable accessibilityRole="button" onPress={() => guardPress(() => router.push('/log'))} style={shell}>
        <View style={styles.wTop}>
          <View style={[styles.wIcon, { backgroundColor: theme.primarySoft }]}>
            <AppIcon name="clock" size={16} color={theme.primaryText} />
          </View>
          <Badge label={`Start ${summary.recommendedSide === 'left' ? 'L' : 'R'}`} tone="primary" />
        </View>
        <ThemedText type={isSmall ? 'headline' : 'section'} numberOfLines={1}>
          {statusLabel}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={isLarge ? 2 : 1}>
          {summary.feedCount} feeds today · every {(summary.targetIntervalMins / 60).toFixed(1)}h
        </ThemedText>
        {isLarge ? (
          <View style={[styles.wPillBox, { backgroundColor: theme.primarySoft }]}>
            <ThemedText type="caption" style={{ color: theme.primaryText, fontWeight: '600' }}>
              Tap to open background nursing timer or manual milk entry
            </ThemedText>
          </View>
        ) : null}
      </Pressable>
    );
  }

  if (id === 'nursing_timer') {
    return (
      <Pressable accessibilityRole="button" onPress={() => guardPress(() => router.push('/log'))} style={shell}>
        <View style={styles.wTop}>
          <View style={[styles.wIcon, { backgroundColor: activeTimer?.isRunning ? theme.primary : theme.primarySoft }]}>
            <AppIcon
              name={activeTimer?.isRunning ? 'pause' : 'play'}
              size={16}
              color={activeTimer?.isRunning ? theme.onTint : theme.primaryText}
            />
          </View>
          <Badge
            label={activeTimer?.isRunning ? 'LIVE' : activeTimer ? 'PAUSED' : 'TIMER'}
            tone={activeTimer?.isRunning ? 'veg' : activeTimer ? 'egg' : 'neutral'}
          />
        </View>
        <ThemedText type="headline" style={{ fontVariant: ['tabular-nums'] }}>
          {activeTimer ? formatTimerClock(timerElapsed) : '00:00'}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
          {activeTimer ? `${activeTimer.activeSide === 'left' ? 'Left' : 'Right'} side` : 'Tap to start session'}
        </ThemedText>
      </Pressable>
    );
  }

  if (id === 'milk_balance') {
    return (
      <Pressable accessibilityRole="button" onPress={() => guardPress(() => router.push('/history'))} style={shell}>
        <View style={styles.wTop}>
          <View style={[styles.wIcon, { backgroundColor: theme.vegSoft }]}>
            <AppIcon name="log" size={16} color={theme.vegText} />
          </View>
          <ThemedText type="caption" themeColor="textMuted">
            {summary.feedCount} feeds
          </ThemedText>
        </View>
        <ThemedText type="headline" numberOfLines={1}>
          {summary.volumeMl > 0
            ? formatVolume(summary.volumeMl, settings.volumeUnit)
            : `${Math.round(summary.nursingSeconds / 60)} min nursed`}
        </ThemedText>
        <View style={[styles.barTrack, { backgroundColor: theme.backgroundElement }]}>
          <View style={{ width: `${leftShare}%`, height: '100%', backgroundColor: theme.primary, borderRadius: Radius.full }} />
        </View>
        <ThemedText type="caption" themeColor="textSecondary">
          L {Math.round(summary.leftSeconds / 60)}m · R {Math.round(summary.rightSeconds / 60)}m
        </ThemedText>
        {isLarge ? (
          <ThemedText type="caption" themeColor="textMuted">
            Breast: {summary.typeCounts.breast} · Expressed: {summary.typeCounts.expressed} · Formula: {summary.typeCounts.formula}
          </ThemedText>
        ) : null}
      </Pressable>
    );
  }

  if (id === 'diapers') {
    return (
      <View style={shell}>
        <View style={styles.wTop}>
          <View style={[styles.wIcon, { backgroundColor: theme.infoSoft }]}>
            <AppIcon name="water" size={16} color={theme.infoText} />
          </View>
          <ThemedText type="caption" themeColor="textMuted">
            {previewMode ? 'Preview' : 'Today'}
          </ThemedText>
        </View>
        <ThemedText type="headline">
          {summary.wetDiapers}W · {summary.dirtyDiapers}D
        </ThemedText>
        <View style={styles.miniActionRow}>
          <Pressable
            accessibilityRole="button"
            disabled={previewMode}
            onPress={() => {
              const entry = addDiaperLog('wet');
              onToast?.('Wet (pee) +1 logged!', () => deleteDiaperLog(entry.id));
            }}
            style={[styles.miniBtn, { backgroundColor: theme.infoSoft, opacity: previewMode ? 0.65 : 1 }]}>
            <ThemedText type="caption" style={{ color: theme.infoText, fontWeight: '700' }}>
              +Pee
            </ThemedText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={previewMode}
            onPress={() => {
              const entry = addDiaperLog('dirty');
              onToast?.('Dirty (poop) +1 logged!', () => deleteDiaperLog(entry.id));
            }}
            style={[styles.miniBtn, { backgroundColor: theme.eggSoft, opacity: previewMode ? 0.65 : 1 }]}>
            <ThemedText type="caption" style={{ color: theme.eggText, fontWeight: '700' }}>
              +Poop
            </ThemedText>
          </Pressable>
        </View>
      </View>
    );
  }

  if (id === 'mom_care') {
    return (
      <View style={shell}>
        <View style={styles.wTop}>
          <View style={[styles.wIcon, { backgroundColor: theme.primarySoft }]}>
            <AppIcon name="heart" size={16} color={theme.primaryText} />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle Vitamin D3 given"
            disabled={previewMode}
            hitSlop={8}
            onPress={() => {
              toggleDailyChecklist(todayKey, 'vitD3Given');
              onToast?.(
                !checklist?.vitD3Given ? 'Vitamin D3 checked!' : 'Vitamin D3 unchecked',
                () => toggleDailyChecklist(todayKey, 'vitD3Given')
              );
            }}>
            <Badge
              label={checklist?.vitD3Given ? 'D3 ✓' : 'D3'}
              tone={checklist?.vitD3Given ? 'veg' : 'neutral'}
            />
          </Pressable>
        </View>
        <ThemedText type="headline">{momWater} / 8 glasses</ThemedText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add one glass of water"
          disabled={previewMode}
          onPress={() => {
            if (momWater >= 16) {
              onToast?.('Maximum 16 glasses logged today');
              return;
            }
            const next = momWater + 1;
            adjustMomWater(todayKey, 1);
            onToast?.(
              next >= 8 ? `Water ${next}/8 — goal reached!` : `Water ${next}/8!`,
              () => adjustMomWater(todayKey, -1)
            );
          }}
          style={[styles.miniBtn, { backgroundColor: theme.infoSoft, opacity: previewMode ? 0.65 : 1 }]}>
          <ThemedText type="caption" style={{ color: theme.infoText, fontWeight: '700' }}>
            +1 Water Glass
          </ThemedText>
        </Pressable>
      </View>
    );
  }

  if (id === 'meals') {
    return (
      <Pressable accessibilityRole="button" onPress={() => guardPress(() => router.push('/meals'))} style={shell}>
        <View style={styles.wTop}>
          <View style={[styles.wIcon, { backgroundColor: theme.vegSoft }]}>
            <AppIcon name="meals" size={16} color={theme.vegText} />
          </View>
          <Badge label="0–4 YRS" tone="veg" />
        </View>
        <ThemedText type="headline">
          {todayMeals.length} meal{todayMeals.length === 1 ? '' : 's'} logged · ~{todayMealCals} kcal
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">
          South & North Indian Veg + Non-Veg recipes with interactive steps
        </ThemedText>
        {isLarge ? (
          <View style={[styles.wPillBox, { backgroundColor: theme.vegSoft }]}>
            <ThemedText type="caption" style={{ color: theme.vegText, fontWeight: '600' }}>
              Tap to open today’s meal planner or pick pantry ingredients
            </ThemedText>
          </View>
        ) : null}
      </Pressable>
    );
  }

  return (
    <Pressable accessibilityRole="button" onPress={() => guardPress(() => router.push('/growth'))} style={shell}>
      <View style={styles.wTop}>
        <View style={[styles.wIcon, { backgroundColor: theme.infoSoft }]}>
          <AppIcon name="scale" size={16} color={theme.infoText} />
        </View>
        <ThemedText type="caption" themeColor="textMuted">
          {growthLogs.length} entries
        </ThemedText>
      </View>
      <ThemedText type="headline">
        {latestGrowth
          ? `${latestGrowth.weightKg.toFixed(2)} kg${latestGrowth.lengthCm ? ` · ${latestGrowth.lengthCm} cm` : ''}`
          : 'No weight logged yet'}
      </ThemedText>
      {isLarge ? <GrowthSparkline entries={growthLogs.slice(-6)} height={84} /> : null}
    </Pressable>
  );
}

export function WidgetStudioModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const isDark = useIsDarkMode();
  const { settings, updateSettings } = useApp();
  const prefs = useResolvedWidgetPrefs();
  const [selectedPreviewId, setSelectedPreviewId] = useState<WidgetId>('next_feed');
  const [previewSize, setPreviewSize] = useState<WidgetSize>('medium');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const flash = (msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  };

  const patchWidget = (id: WidgetId, patch: Partial<WidgetPreference>) => {
    const next = prefs.map((p) => (p.id === id ? { ...p, ...patch } : p));
    const extra: Partial<typeof settings> = {};
    if (patch.enabled === true && id === 'diapers' && settings.diaperTrackingEnabled === false) {
      extra.diaperTrackingEnabled = true;
    }
    if (patch.enabled === true && id === 'vaccines' && settings.vaccineTrackingEnabled === false) {
      extra.vaccineTrackingEnabled = true;
    }
    updateSettings({ widgetPrefs: next, ...extra });
  };

  const previewMeta = WIDGET_META[selectedPreviewId];
  const livePreviewSize: WidgetSize = previewMeta.sizes.includes(previewSize)
    ? previewSize
    : previewMeta.sizes[previewMeta.sizes.length - 1];

  const homeWidgetHelp =
    Platform.OS === 'ios'
      ? 'iOS: Long-press any empty space on your iPhone home screen → tap Edit / + in the top-left → search Nourish → add any widget size.'
      : 'Android: Long-press any empty space on your home screen → tap Widgets → scroll to Nourish → drag any of the 4 resizable widgets onto your screen.';

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
          <View style={{ flex: 1 }}>
            <ThemedText type="subtitle">Widget Studio</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              Customize cards & sizes shown on Home
            </ThemedText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close widget studio"
            hitSlop={8}
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: theme.backgroundElement }]}>
            <AppIcon name="close" size={20} color={theme.text} />
          </Pressable>
        </View>

        {/* Single Sticky Read-Only Preview at Top */}
        <View style={[styles.stickyPreview, { backgroundColor: theme.backgroundElement, borderBottomColor: theme.border }]}>
          <View style={styles.rowBetween}>
            <ThemedText type="caption" style={{ fontWeight: '700', color: theme.textSecondary }}>
              PREVIEW · {previewMeta.title.toUpperCase()}
            </ThemedText>
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {previewMeta.sizes.map((sz) => (
                <Chip
                  key={sz}
                  label={sz === 'small' ? 'S' : sz === 'medium' ? 'M' : 'L'}
                  selected={livePreviewSize === sz}
                  onPress={() => setPreviewSize(sz)}
                />
              ))}
            </View>
          </View>
          <View style={livePreviewSize === 'small' ? { width: '54%', alignSelf: 'center' } : undefined}>
            <WidgetCard id={selectedPreviewId} size={livePreviewSize} previewMode />
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.modalScroll}>
          <View style={styles.modalInner}>
            <Card tone="infoSoft" style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <AppIcon name="info" size={16} color={theme.infoText} />
                <ThemedText type="smallBold" style={{ color: theme.infoText }}>
                  Add to Phone Home Screen
                </ThemedText>
              </View>
              <ThemedText type="caption" themeColor="textSecondary">
                {homeWidgetHelp}
              </ThemedText>
            </Card>

            {/* Compact Widget Toggle + Size Rows */}
            <Card style={{ gap: 0, paddingVertical: Spacing.one }}>
              {prefs.map((pref, idx) => {
                const meta = WIDGET_META[pref.id];
                const isSelected = selectedPreviewId === pref.id;
                return (
                  <Pressable
                    key={pref.id}
                    accessibilityRole="button"
                    onPress={() => setSelectedPreviewId(pref.id)}
                    style={[
                      styles.compactRow,
                      idx > 0 && !isSelected ? { borderTopWidth: 1, borderTopColor: theme.border } : null,
                      isSelected
                        ? {
                            backgroundColor: theme.primarySoft,
                            borderColor: theme.primary,
                            borderWidth: 1,
                            paddingHorizontal: Spacing.two,
                          }
                        : null,
                    ]}>
                    <View style={[styles.wIcon, { backgroundColor: theme.backgroundElement }]}>
                      <AppIcon name={meta.icon} size={16} color={isSelected ? theme.primaryText : theme.textSecondary} />
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <ThemedText type="smallBold">{meta.title}</ThemedText>
                      <View style={{ flexDirection: 'row', gap: 4, flexWrap: 'wrap' }}>
                        {meta.sizes.map((sz) => (
                          <Pressable
                            key={sz}
                            accessibilityRole="button"
                            accessibilityLabel={`Set ${meta.title} size to ${sz}`}
                            hitSlop={6}
                            onPress={() => {
                              setSelectedPreviewId(pref.id);
                              patchWidget(pref.id, { size: sz, enabled: true });
                              flash(`${meta.title} set to ${sz}`);
                            }}
                            style={[
                              styles.miniSizePill,
                              {
                                backgroundColor:
                                  pref.enabled && pref.size === sz
                                    ? theme.vegSoft
                                    : theme.backgroundElement,
                              },
                            ]}>
                            <ThemedText
                              type="caption"
                              style={{
                                color:
                                  pref.enabled && pref.size === sz
                                    ? theme.vegText
                                    : theme.textMuted,
                                fontWeight: '700',
                                fontSize: 11,
                              }}>
                              {sz === 'small' ? 'S' : sz === 'medium' ? 'M' : 'L'}
                            </ThemedText>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                    <Switch
                      value={pref.enabled}
                      onValueChange={(v) => {
                        setSelectedPreviewId(pref.id);
                        patchWidget(pref.id, { enabled: v });
                        flash(
                          v
                            ? `${meta.title} enabled on Home`
                            : `${meta.title} hidden from Home`
                        );
                      }}
                      trackColor={{ false: theme.backgroundSelected, true: theme.primary }}
                      thumbColor={isDark ? (pref.enabled ? theme.onTint : theme.text) : '#FFFFFF'}
                    />
                  </Pressable>
                );
              })}
            </Card>

            <Button
              title="Reset Default Layout"
              variant="secondary"
              size="sm"
              icon="refresh"
              onPress={() => {
                updateSettings({ widgetPrefs: DEFAULT_WIDGET_PREFS });
                flash('Default widget layout restored!');
              }}
            />
          </View>
        </ScrollView>

        <ToastBanner
          message={toast}
          hasTabBar={false}
          onDismiss={() => setToast(null)}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  board: { gap: Spacing.three },
  boardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  emptyCard: { alignItems: 'center', gap: Spacing.two },
  smallRow: { flexDirection: 'row', gap: Spacing.three },
  fullRow: { flexDirection: 'row' },
  smallSlot: { flex: 1 },
  fullSlot: { flex: 1 },
  addSlot: {
    minHeight: 128,
    borderRadius: Radius.tile,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  widgetShell: {
    borderRadius: Radius.tile,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: Spacing.three + 2,
    gap: Spacing.two,
    justifyContent: 'space-between',
  },
  wTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  wIcon: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wPillBox: {
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
  },
  barTrack: {
    height: 7,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  miniActionRow: { flexDirection: 'row', gap: 6 },
  miniBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    minHeight: 38,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
  },
  stickyPreview: {
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
    gap: Spacing.two,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalScroll: {
    padding: Spacing.four,
    paddingBottom: 96,
    alignItems: 'center',
  },
  modalInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Radius.sm,
  },
  miniSizePill: {
    minWidth: 34,
    height: 32,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
});
