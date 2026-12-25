import { getNextPriorityVaccines } from '@/data/indian-vaccines';
import type {
  ActiveBreastTimer,
  AppSettings,
  BabyProfile,
  DailyChecklist,
  DiaperLog,
  FeedLog,
  VaccineRecord,
} from '@/types/models';
import { computeTodaySummary } from '@/utils/analytics';
import {
  formatTimeShort,
  formatVolume,
  getBabyAgeBreakdown,
  toLocalDateKey,
} from '@/utils/baby-age';
import type { AllWidgetSnapshots } from '@/widgets/widget-types';

export function buildAllWidgetSnapshots(params: {
  profile: BabyProfile;
  feedLogs: FeedLog[];
  diaperLogs: DiaperLog[];
  checklists: Record<string, DailyChecklist>;
  activeTimer: ActiveBreastTimer | null;
  vaccineRecords: Record<string, VaccineRecord>;
  settings: AppSettings;
  now?: Date;
}): AllWidgetSnapshots {
  const {
    profile,
    feedLogs,
    diaperLogs,
    checklists,
    activeTimer,
    vaccineRecords,
    settings,
    now = new Date(),
  } = params;

  const todayKey = toLocalDateKey(now);
  const age = getBabyAgeBreakdown(profile.dob, now);
  const summary = computeTodaySummary(feedLogs, diaperLogs, profile, now);
  const checklist = checklists[todayKey];
  const momWater = checklist?.momWaterGlasses ?? 0;
  const diaperEnabled = settings.diaperTrackingEnabled !== false;
  const vaccineEnabled = settings.vaccineTrackingEnabled !== false;

  const minsLeft = Math.max(0, summary.targetIntervalMins - (summary.minutesSinceLastFeed ?? 0));
  const nextFeedLabel =
    summary.minutesSinceLastFeed === null
      ? 'Log First Feed'
      : minsLeft === 0
        ? 'Feed Due Now'
        : `In ${Math.floor(minsLeft / 60)}h ${minsLeft % 60}m`;

  const sideLabel = summary.recommendedSide === 'left' ? 'Left' : 'Right';
  const volumeLabel =
    summary.volumeMl > 0
      ? formatVolume(summary.volumeMl, settings.volumeUnit)
      : `${Math.round(summary.nursingSeconds / 60)}m nursed`;

  const vacSummary = getNextPriorityVaccines(profile.dob, vaccineRecords, now);
  const nextDue =
    vacSummary.overdue[0] ??
    vacSummary.dueSoon[0] ??
    vacSummary.nextMilestoneItems[0] ??
    null;
  const isOverdue = vacSummary.overdue.length > 0;
  const isDueSoon = vacSummary.dueSoon.length > 0;
  const badgeLabel = isOverdue
    ? 'OVERDUE'
    : isDueSoon
      ? 'DUE SOON'
      : nextDue
        ? 'UPCOMING'
        : 'ALL DONE';

  return {
    dashboard: {
      babyName: profile.name || 'Baby',
      ageLabel: age.label,
      nextFeedLabel,
      recommendedSide: sideLabel,
      feedsToday: summary.feedCount,
      volumeLabel,
      wetDiapers: summary.wetDiapers,
      dirtyDiapers: summary.dirtyDiapers,
      diaperEnabled,
      momWater,
      vaccineBadge: badgeLabel,
      vaccineLine: nextDue
        ? `${nextDue.item.shortName} · Due ${nextDue.dueDateKey}`
        : `${vacSummary.completedCount}/${vacSummary.totalCount} completed`,
      vaccineUrgent: isOverdue,
      vaccineEnabled,
      timerActive: !!activeTimer?.isRunning,
      updatedAtLabel: formatTimeShort(now.toISOString()),
    },
    feed: {
      babyName: profile.name || 'Baby',
      statusLabel: activeTimer?.isRunning ? 'Timing...' : nextFeedLabel,
      subLabel: activeTimer?.isRunning
        ? `${activeTimer.activeSide === 'left' ? 'Left' : 'Right'} side running`
        : summary.lastFeed
          ? `Last: ${formatTimeShort(summary.lastFeed.startedAt)}`
          : 'Tap to start logging',
      sideLabel,
      feedsToday: summary.feedCount,
      timerRunning: !!activeTimer?.isRunning,
    },
    diapers: {
      wetCount: summary.wetDiapers,
      dirtyCount: summary.dirtyDiapers,
      momWater,
      vitD3Done: !!checklist?.vitD3Given,
      diaperEnabled,
    },
    vaccines: {
      babyName: profile.name || 'Baby',
      badgeLabel,
      title: nextDue
        ? `${nextDue.item.stageLabel}: ${nextDue.item.name}`
        : 'All IAP doses logged!',
      dueDateLabel: nextDue
        ? isOverdue
          ? `Overdue · target was ${nextDue.dueDateKey}`
          : `Target due date: ${nextDue.dueDateKey}`
        : 'Great job staying up to date',
      progressLabel: `${vacSummary.completedCount}/${vacSummary.totalCount} logged`,
      importanceLine: nextDue
        ? nextDue.item.protectsAgainst
        : 'Tap to review full Indian pediatrician schedule',
      isOverdue,
      isDueSoon,
    },
  };
}
