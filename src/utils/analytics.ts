import { getNextPriorityVaccines } from '@/data/indian-vaccines';
import { getFoodById } from '@/data/meal-plans';
import type {
  BabyProfile,
  BreastSide,
  DiaperLog,
  FeedLog,
  GrowthEntry,
  TriedFoodRecord,
  VaccineRecord,
  VolumeUnit,
} from '@/types/models';
import {
  formatVolume,
  getBabyAgeBreakdown,
  getDefaultFeedIntervalMins,
  getStageForAgeMonths,
  toLocalDateKey,
} from './baby-age';

export interface DailySeriesPoint {
  dateKey: string;
  label: string;
  feedCount: number;
  volumeMl: number;
  nursingMins: number;
  wetDiapers: number;
  dirtyDiapers: number;
}

export interface TodaySummary {
  feedCount: number;
  volumeMl: number;
  nursingSeconds: number;
  leftSeconds: number;
  rightSeconds: number;
  wetDiapers: number;
  dirtyDiapers: number;
  lastFeed: FeedLog | null;
  recommendedSide: BreastSide;
  minutesSinceLastFeed: number | null;
  targetIntervalMins: number;
  avgIntervalMins: number | null;
  typeCounts: {
    breast: number;
    expressed: number;
    formula: number;
  };
  todayHours: { hour: number; type: FeedLog['type'] }[];
}

export interface SmartInsight {
  id: string;
  tone: 'good' | 'info' | 'gentle';
  title: string;
  body: string;
}

export function sortLogsNewestFirst<T extends { startedAt?: string; loggedAt?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const tA = new Date(a.startedAt ?? a.loggedAt ?? 0).getTime();
    const tB = new Date(b.startedAt ?? b.loggedAt ?? 0).getTime();
    return tB - tA;
  });
}

export function computeTodaySummary(
  feedLogs: FeedLog[],
  diaperLogs: DiaperLog[],
  profile: BabyProfile | null,
  now: Date = new Date()
): TodaySummary {
  const todayKey = toLocalDateKey(now);
  const sortedFeeds = sortLogsNewestFirst(feedLogs);
  const todayFeeds = sortedFeeds.filter((f) => toLocalDateKey(f.startedAt) === todayKey);
  const todayDiapers = diaperLogs.filter((d) => toLocalDateKey(d.loggedAt) === todayKey);

  let volumeMl = 0;
  let nursingSeconds = 0;
  let leftSeconds = 0;
  let rightSeconds = 0;
  const typeCounts = { breast: 0, expressed: 0, formula: 0 };

  for (const feed of todayFeeds) {
    volumeMl += feed.volumeMl ?? 0;
    leftSeconds += feed.leftSeconds ?? 0;
    rightSeconds += feed.rightSeconds ?? 0;
    nursingSeconds += (feed.leftSeconds ?? 0) + (feed.rightSeconds ?? 0);
    typeCounts[feed.type] += 1;
  }

  let wetDiapers = 0;
  let dirtyDiapers = 0;
  for (const d of todayDiapers) {
    if (d.type === 'wet' || d.type === 'both') wetDiapers += 1;
    if (d.type === 'dirty' || d.type === 'both') dirtyDiapers += 1;
  }

  const lastFeed = sortedFeeds[0] ?? null;
  const lastBreastFeed = sortedFeeds.find((f) => f.type === 'breast' && f.lastSide);
  const recommendedSide: BreastSide =
    lastBreastFeed?.lastSide === 'left' ? 'right' : 'left';

  const minutesSinceLastFeed = lastFeed
    ? Math.max(0, Math.floor((now.getTime() - new Date(lastFeed.startedAt).getTime()) / 60000))
    : null;

  const age = profile ? getBabyAgeBreakdown(profile.dob, now) : { months: 0, totalDays: 14 };
  const targetIntervalMins =
    profile?.targetFeedIntervalMins && profile.targetFeedIntervalMins > 0
      ? profile.targetFeedIntervalMins
      : getDefaultFeedIntervalMins(age.months, age.totalDays);

  // Average interval across last 24h (up to 12 feeds)
  const cutoff24h = now.getTime() - 24 * 60 * 60 * 1000;
  const recent24h = sortedFeeds.filter((f) => new Date(f.startedAt).getTime() >= cutoff24h);
  let avgIntervalMins: number | null = null;
  if (recent24h.length >= 2) {
    let totalGap = 0;
    let gapCount = 0;
    for (let i = 0; i < recent24h.length - 1; i++) {
      const gap =
        (new Date(recent24h[i].startedAt).getTime() -
          new Date(recent24h[i + 1].startedAt).getTime()) /
        60000;
      if (gap >= 15 && gap <= 720) {
        totalGap += gap;
        gapCount += 1;
      }
    }
    if (gapCount > 0) {
      avgIntervalMins = Math.round(totalGap / gapCount);
    }
  }

  const todayHours = todayFeeds.map((f) => {
    const dt = new Date(f.startedAt);
    return {
      hour: dt.getHours() + dt.getMinutes() / 60,
      type: f.type,
    };
  });

  return {
    feedCount: todayFeeds.length,
    volumeMl: Math.round(volumeMl),
    nursingSeconds,
    leftSeconds,
    rightSeconds,
    wetDiapers,
    dirtyDiapers,
    lastFeed,
    recommendedSide,
    minutesSinceLastFeed,
    targetIntervalMins,
    avgIntervalMins,
    typeCounts,
    todayHours,
  };
}

export function computeDailySeries(
  feedLogs: FeedLog[],
  diaperLogs: DiaperLog[],
  days: 7 | 14 = 7,
  now: Date = new Date()
): DailySeriesPoint[] {
  const map = new Map<string, DailySeriesPoint>();
  const orderedKeys: string[] = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = toLocalDateKey(d);
    const label = d.toLocaleDateString([], { weekday: 'narrow' });
    orderedKeys.push(key);
    map.set(key, {
      dateKey: key,
      label: days === 7 ? d.toLocaleDateString([], { weekday: 'short' }).slice(0, 3) : `${d.getDate()}`,
      feedCount: 0,
      volumeMl: 0,
      nursingMins: 0,
      wetDiapers: 0,
      dirtyDiapers: 0,
    });
    if (!label) continue;
  }

  for (const feed of feedLogs) {
    const point = map.get(toLocalDateKey(feed.startedAt));
    if (!point) continue;
    point.feedCount += 1;
    point.volumeMl += feed.volumeMl ?? 0;
    point.nursingMins += Math.round(((feed.leftSeconds ?? 0) + (feed.rightSeconds ?? 0)) / 60);
  }

  for (const diaper of diaperLogs) {
    const point = map.get(toLocalDateKey(diaper.loggedAt));
    if (!point) continue;
    if (diaper.type === 'wet' || diaper.type === 'both') point.wetDiapers += 1;
    if (diaper.type === 'dirty' || diaper.type === 'both') point.dirtyDiapers += 1;
  }

  return orderedKeys.map((k) => map.get(k)!);
}

export function buildSmartInsights(
  summary: TodaySummary,
  feedLogs: FeedLog[],
  diaperLogs: DiaperLog[],
  profile: BabyProfile | null,
  now: Date = new Date()
): SmartInsight[] {
  const insights: SmartInsight[] = [];
  const age = profile ? getBabyAgeBreakdown(profile.dob, now) : { months: 0, totalDays: 14 };

  const cutoff24h = now.getTime() - 24 * 60 * 60 * 1000;
  const feeds24h = feedLogs.filter((f) => new Date(f.startedAt).getTime() >= cutoff24h).length;
  const wet24h = diaperLogs.filter(
    (d) => (d.type === 'wet' || d.type === 'both') && new Date(d.loggedAt).getTime() >= cutoff24h
  ).length;

  if (feedLogs.length === 0) {
    return [
      {
        id: 'welcome',
        tone: 'info',
        title: 'Ready when you are',
        body: 'Log your first milk feed or wet diaper to unlock daily rhythm insights and charts.',
      },
    ];
  }

  if (age.months < 2 && feeds24h >= 8 && feeds24h <= 14) {
    insights.push({
      id: 'newborn-rhythm',
      tone: 'good',
      title: `${feeds24h} feeds in the last 24h`,
      body: 'Right in the typical newborn range (8–12+ feeds/day). Frequent feeds help build milk supply.',
    });
  } else if (age.months < 2 && feeds24h > 0 && feeds24h < 6) {
    insights.push({
      id: 'gentle-check',
      tone: 'gentle',
      title: `${feeds24h} feeds logged in 24h`,
      body: 'If you have not logged a few sessions, no worries. Newborns usually feed 8–12 times a day — check in with your pediatrician if baby seems very sleepy.',
    });
  } else if (summary.avgIntervalMins) {
    const hrs = (summary.avgIntervalMins / 60).toFixed(1);
    insights.push({
      id: 'interval',
      tone: 'info',
      title: `Average gap: ${hrs} hours`,
      body: 'Keep watching early hunger cues (rooting, hand-to-mouth) rather than waiting for crying.',
    });
  }

  if (wet24h >= 6) {
    insights.push({
      id: 'hydration-good',
      tone: 'good',
      title: `${wet24h} wet diapers in 24h`,
      body: 'Great hydration cue! Consistent wet diapers are one of the best signs baby is getting enough milk.',
    });
  } else if (wet24h > 0 && age.totalDays >= 6 && wet24h < 4) {
    insights.push({
      id: 'hydration-watch',
      tone: 'gentle',
      title: 'Track wet diapers closely',
      body: 'After day 6, babies typically have 6+ heavy wet diapers in 24 hours. Log diapers as you change them, and call your pediatrician if wet diapers stay low.',
    });
  }

  // Left/Right breast balance tip
  const totalBreast = summary.leftSeconds + summary.rightSeconds;
  if (totalBreast >= 300) {
    const leftPct = Math.round((summary.leftSeconds / totalBreast) * 100);
    if (leftPct >= 65) {
      insights.push({
        id: 'side-balance',
        tone: 'info',
        title: 'Try starting on the Right side next',
        body: `Today leaned ${leftPct}% Left. Alternating starting sides keeps milk supply comfortable and balanced.`,
      });
    } else if (leftPct <= 35) {
      insights.push({
        id: 'side-balance',
        tone: 'info',
        title: 'Try starting on the Left side next',
        body: `Today leaned ${100 - leftPct}% Right. Alternating starting sides keeps milk supply comfortable and balanced.`,
      });
    }
  }

  return insights.slice(0, 3);
}

export function buildPediatricianSummary(params: {
  profile: BabyProfile | null;
  feedLogs: FeedLog[];
  diaperLogs: DiaperLog[];
  growthLogs: GrowthEntry[];
  triedFoods: Record<string, TriedFoodRecord>;
  vaccineRecords?: Record<string, VaccineRecord>;
  volumeUnit?: VolumeUnit;
  now?: Date;
}): string {
  const now = params.now ?? new Date();
  const unit: VolumeUnit = params.volumeUnit ?? 'ml';
  const age = params.profile ? getBabyAgeBreakdown(params.profile.dob, now) : null;
  const stage = getStageForAgeMonths(age?.months ?? 0);
  const series = computeDailySeries(params.feedLogs, params.diaperLogs, 7, now);
  const cutoff7d = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const feeds7d = params.feedLogs.filter((f) => new Date(f.startedAt).getTime() >= cutoff7d);
  const burpedCount = feeds7d.filter((f) => f.burped).length;
  const spitUpCount = feeds7d.filter((f) => f.spitUp !== 'none').length;

  const activeDays = series.filter((d) => d.feedCount > 0 || d.wetDiapers > 0).length || 1;
  const avgFeeds = (series.reduce((s, d) => s + d.feedCount, 0) / activeDays).toFixed(1);
  const avgVolMl = Math.round(series.reduce((s, d) => s + d.volumeMl, 0) / activeDays);
  const avgNurse = Math.round(series.reduce((s, d) => s + d.nursingMins, 0) / activeDays);
  const avgWet = (series.reduce((s, d) => s + d.wetDiapers, 0) / activeDays).toFixed(1);
  const avgDirty = (series.reduce((s, d) => s + d.dirtyDiapers, 0) / activeDays).toFixed(1);

  const latestGrowth = params.growthLogs[params.growthLogs.length - 1];
  const flaggedFoods = Object.values(params.triedFoods).filter((t) => t.reaction !== 'none');
  const vacSummary =
    params.profile && params.vaccineRecords
      ? getNextPriorityVaccines(params.profile.dob, params.vaccineRecords, now)
      : null;

  const lines = [
    `NOURISH — 7-Day Pediatrician Visit Summary`,
    `Generated: ${toLocalDateKey(now)}`,
    ``,
    `Baby: ${params.profile?.name ?? 'Baby'} (${age?.label ?? '--'})`,
    `DOB: ${params.profile?.dob ?? '--'} · Stage: ${stage.label} (${stage.title})`,
    `Primary feed mode: ${params.profile?.primaryFeedMode ?? 'mixed'} · Diet: ${params.profile?.dietPreference ?? 'non_veg'}`,
    `Birth weight: ${params.profile?.birthWeightKg ?? '--'} kg`,
    latestGrowth
      ? `Latest growth (${latestGrowth.date}): ${latestGrowth.weightKg.toFixed(2)} kg${latestGrowth.lengthCm ? `, ${latestGrowth.lengthCm} cm length` : ''}${latestGrowth.headCm ? `, ${latestGrowth.headCm} cm head` : ''}`
      : `Latest growth: not logged yet`,
    ``,
    `7-Day Averages (across ${activeDays} active day(s)):`,
    `- Feeds / day: ${avgFeeds}`,
    `- Formula/EBM volume / day: ${formatVolume(avgVolMl, unit)}`,
    `- Direct nursing / day: ${avgNurse} min`,
    `- Burped: ${burpedCount}/${feeds7d.length} feeds · Spit-up episodes: ${spitUpCount}`,
    `- Wet diapers / day: ${avgWet}`,
    `- Dirty diapers / day: ${avgDirty}`,
  ];

  if (vacSummary) {
    lines.push(
      ``,
      `Vaccines: ${vacSummary.completedCount}/${vacSummary.totalCount} doses logged` +
        (vacSummary.nextMilestoneLabel
          ? ` · Next: ${vacSummary.nextMilestoneLabel} (${vacSummary.nextMilestoneDateKey ?? '--'})`
          : '')
    );
  }

  lines.push(
    ``,
    `New foods tried: ${Object.keys(params.triedFoods).length}`,
    flaggedFoods.length > 0
      ? `Foods with noted reactions: ${flaggedFoods
          .map((f) => `${getFoodById(f.foodId)?.name ?? f.foodId} (${f.reaction})`)
          .join(', ')}`
      : `Foods with noted reactions: None`
  );

  return lines.join('\n');
}
