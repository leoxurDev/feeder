import type { DiaperLog, FeedLog, GrowthEntry, TriedFoodRecord } from '@/types/models';
import { toLocalDateKey } from './baby-age';

export function buildDemoData(now: Date = new Date()): {
  feedLogs: FeedLog[];
  diaperLogs: DiaperLog[];
  growthLogs: GrowthEntry[];
  triedFoods: Record<string, TriedFoodRecord>;
} {
  const feedLogs: FeedLog[] = [];
  const diaperLogs: DiaperLog[] = [];

  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const baseDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOffset);
    const hours = dayOffset === 0 ? [1, 4, 7, 10, 13, 16, 19].filter((h) => h <= now.getHours()) : [1, 4, 7, 9.5, 12, 14.5, 17, 19.5, 22];

    hours.forEach((h, idx) => {
      const hr = Math.floor(h);
      const min = Math.round((h - hr) * 60) + ((dayOffset * 7 + idx * 5) % 18);
      const started = new Date(baseDay.getFullYear(), baseDay.getMonth(), baseDay.getDate(), hr, min % 60);
      if (started.getTime() > now.getTime()) return;

      const isBottle = idx % 3 === 1;
      const isExpressed = idx % 5 === 4;
      const type = isBottle ? 'formula' : isExpressed ? 'expressed' : 'breast';
      const durationSecs = type === 'breast' ? (12 + ((idx + dayOffset) % 8)) * 60 : 0;
      const leftSecs = type === 'breast' ? (idx % 2 === 0 ? Math.round(durationSecs * 0.6) : Math.round(durationSecs * 0.4)) : 0;
      const rightSecs = type === 'breast' ? durationSecs - leftSecs : 0;
      const volumeMl = type === 'breast' ? undefined : 60 + ((idx + dayOffset) % 4) * 15;
      const ended = new Date(started.getTime() + (durationSecs > 0 ? durationSecs * 1000 : 12 * 60 * 1000));

      feedLogs.push({
        id: `demo_feed_${dayOffset}_${idx}`,
        type,
        startedAt: started.toISOString(),
        endedAt: ended.toISOString(),
        leftSeconds: leftSecs,
        rightSeconds: rightSecs,
        lastSide: type === 'breast' ? (idx % 2 === 0 ? 'right' : 'left') : undefined,
        volumeMl,
        utensil: type === 'breast' ? 'breast' : type === 'expressed' ? 'paladai' : 'bottle',
        formulaNote: type === 'formula' ? 'Standard scoop ratio' : undefined,
        burped: idx % 4 !== 3,
        spitUp: idx % 6 === 5 ? 'mild' : 'none',
        mood: idx % 5 === 0 ? 'sleepy' : 'calm',
        note: type === 'expressed' ? 'Fed calmly with spouted cup' : undefined,
      });

      if (idx % 2 === 0 || dayOffset === 0) {
        const diaperTime = new Date(started.getTime() + 15 * 60 * 1000);
        if (diaperTime.getTime() <= now.getTime()) {
          diaperLogs.push({
            id: `demo_diaper_${dayOffset}_${idx}`,
            type: idx % 4 === 0 ? 'both' : 'wet',
            loggedAt: diaperTime.toISOString(),
          });
        }
      }
    });
  }

  const day30 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 28);
  const day14 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 14);

  const growthLogs: GrowthEntry[] = [
    { id: 'demo_g1', date: toLocalDateKey(day30), weightKg: 3.1, lengthCm: 49.5, headCm: 34.0, note: 'Birth check' },
    { id: 'demo_g2', date: toLocalDateKey(day14), weightKg: 3.45, lengthCm: 51.0, headCm: 35.1, note: '2-week pediatric visit' },
    { id: 'demo_g3', date: toLocalDateKey(now), weightKg: 3.85, lengthCm: 52.4, headCm: 36.0, note: 'Steady healthy gain' },
  ];

  return {
    feedLogs,
    diaperLogs,
    growthLogs,
    triedFoods: {},
  };
}
