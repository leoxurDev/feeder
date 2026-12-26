import type { AgeStageId, AgeStageInfo } from '@/types/models';

export const AGE_STAGES: AgeStageInfo[] = [
  {
    id: '0-6m',
    label: '0–6 Months',
    shortLabel: '0–6m',
    minMonths: 0,
    maxMonths: 6,
    title: 'Exclusive Milk',
    summary: 'Breast milk or infant formula provides 100% of baby nutrition and hydration.',
    milkGuidance: 'Feed on demand (typically 8–12 times in 24h for newborns, ~6–8 as baby grows).',
    mealsPerDay: 'Milk only (+ Mom recovery diet)',
    keyNutrients: ['Hydration', 'Fat / DHA', 'Vitamin D3 (drops)', 'Lactose'],
    safetyRules: [
      'No plain water before 6 months (unless pediatrician advises)',
      'No honey, sugar/jaggery water, gripe water, or herbal tonics',
      'Ask your pediatrician about Vitamin D3 drops (IAP recommends 400 IU/day)',
    ],
    dailyTarget: { caloriesKcal: 520, proteinG: 9, ironMg: 0.3, calciumMg: 210 },
  },
  {
    id: '6-7m',
    label: '6–7 Months',
    shortLabel: '6–7m',
    minMonths: 6,
    maxMonths: 7,
    title: 'First Tastes & Purees',
    summary: 'Introduce single-ingredient, smooth Indian purees alongside regular milk feeds.',
    milkGuidance: 'Milk remains the main source of nutrition (~5–6 feeds/day).',
    mealsPerDay: '1–2 small meals/day (2–3 tbsp each)',
    keyNutrients: ['Iron', 'Zinc', 'Healthy Fats', 'Vitamin A'],
    safetyRules: [
      'Zero added salt, sugar, or honey',
      'Introduce one new food every 3 days to watch for reactions',
      'Always sit baby upright — never feed lying down',
    ],
    dailyTarget: { caloriesKcal: 620, proteinG: 11, ironMg: 5, calciumMg: 260 },
  },
  {
    id: '7-9m',
    label: '7–9 Months',
    shortLabel: '7–9m',
    minMonths: 7,
    maxMonths: 9,
    title: 'Iron-Rich Mashed Combos',
    summary: 'Move from runny purees to thicker mashed combinations with dal, grains, and veggies.',
    milkGuidance: 'Continue breastfeeding or formula (~4–5 feeds/day).',
    mealsPerDay: '2–3 mashed meals/day (½ small bowl each)',
    keyNutrients: ['Iron + Vitamin C', 'Protein', 'Calcium', 'Folate'],
    safetyRules: [
      'No added salt, sugar, or honey under 12 months',
      'Add a drop of lemon/orange/tomato with dal or greens for iron absorption',
      'Keep cow/buffalo milk only in cooking (curd/paneer ok), not as main drink',
    ],
    dailyTarget: { caloriesKcal: 680, proteinG: 12, ironMg: 7, calciumMg: 280 },
  },
  {
    id: '9-12m',
    label: '9–12 Months',
    shortLabel: '9–12m',
    minMonths: 9,
    maxMonths: 12,
    title: 'Soft Finger Foods',
    summary: 'Encourage chewing and pincer grasp with soft, mashable finger foods and lumps.',
    milkGuidance: 'Milk feeds (~3–4/day) now share space with solid meals.',
    mealsPerDay: '3 meals + 1 snack/day (½–¾ small bowl)',
    keyNutrients: ['Iron', 'Protein', 'Calcium', 'Omega-3 / DHA'],
    safetyRules: [
      'Quarter grapes/cherry tomatoes; flatten chickpeas/peas to prevent choking',
      'Still no honey, added salt, sugar, or whole nuts',
      'Practice sipping water from an open cup or straw cup',
    ],
    dailyTarget: { caloriesKcal: 760, proteinG: 13, ironMg: 8, calciumMg: 300 },
  },
  {
    id: '12-18m',
    label: '12–18 Months',
    shortLabel: '12–18m',
    minMonths: 12,
    maxMonths: 18,
    title: 'Toddler Transition',
    summary: 'Baby joins the family pot with mild spices, balanced plates, and self-feeding.',
    milkGuidance: 'Whole milk allowed now — cap cow/buffalo milk at 400–500 ml/day to protect iron.',
    mealsPerDay: '3 meals + 2 mini snacks/day',
    keyNutrients: ['Iron', 'Vitamin B12', 'Protein', 'Calcium'],
    safetyRules: [
      'Honey is safe after 12 months; keep added sugar minimal',
      'Avoid whole nuts, popcorn, hard raw carrot sticks, and whole grapes',
      'Offer meals seated at the table without screens',
    ],
    dailyTarget: { caloriesKcal: 920, proteinG: 14, ironMg: 7, calciumMg: 500 },
  },
  {
    id: '18-24m',
    label: '18–24 Months',
    shortLabel: '18–24m',
    minMonths: 18,
    maxMonths: 24,
    title: 'Balanced Mini Meals',
    summary: 'Combine grains/millets, dal/animal protein, vegetables, curd, and seasonal fruit.',
    milkGuidance: 'Continue breastfeeding if desired; keep animal milk ≤ 400–500 ml/day.',
    mealsPerDay: '3 main meals + 2 healthy snacks',
    keyNutrients: ['Iron', 'Vitamin B12', 'Zinc', 'Calcium'],
    safetyRules: [
      'Serve nuts finely powdered or as thin smooth nut butter',
      'Minimize packaged biscuits, chips, and sweetened drinks',
      'Rotate millets (ragi, bajra, jowar) with rice and wheat',
    ],
    dailyTarget: { caloriesKcal: 1010, proteinG: 15, ironMg: 7, calciumMg: 500 },
  },
  {
    id: '24-36m',
    label: '2–3 Years',
    shortLabel: '2–3y',
    minMonths: 24,
    maxMonths: 36,
    title: 'Active Toddler Plate',
    summary: 'Build colorful, varied plates for energy, immunity, gut health, and steady growth.',
    milkGuidance: 'Dairy counts include milk, plain curd, buttermilk, and cottage cheese (max 400–500 ml milk).',
    mealsPerDay: '3 meals + 2 nutritious snacks',
    keyNutrients: ['Protein', 'Fiber', 'Vitamin B12', 'Vitamin D'],
    safetyRules: [
      'Encourage chewing properly while seated',
      'Avoid tea, coffee, aerated drinks, and excess salty snacks',
      'Include daily outdoor morning sunlight for Vitamin D support',
    ],
    dailyTarget: { caloriesKcal: 1120, proteinG: 16, ironMg: 8, calciumMg: 500 },
  },
  {
    id: '36-48m',
    label: '3–4 Years',
    shortLabel: '3–4y',
    minMonths: 36,
    maxMonths: 48,
    title: 'Preschooler & Tiffin Habits',
    summary: 'Establish joyful family meal routines, homemade tiffins, and strong protein/iron habits.',
    milkGuidance: '2 small dairy servings daily (curd, paneer, milk) alongside plenty of water.',
    mealsPerDay: '3 meals + 1–2 tiffin/evening snacks',
    keyNutrients: ['Iron', 'Protein', 'Calcium', 'Omega-3 & B12'],
    safetyRules: [
      'Keep tiffin boxes low-sugar, colorful, and easy for little hands',
      'Involve your child in picking vegetables and washing fruit',
      'Stick to consistent meal times to prevent constant grazing',
    ],
    dailyTarget: { caloriesKcal: 1250, proteinG: 18, ironMg: 9, calciumMg: 550 },
  },
];

export const ML_PER_OZ = 29.5735;

const YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const STRICT_NUMBER_PATTERN = /^\d+(\.\d+)?$/;

export function isValidYmd(ymd: string): boolean {
  const clean = ymd.trim();
  if (!YMD_PATTERN.test(clean)) return false;
  const [y, m, d] = clean.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function isFutureYmd(ymd: string, now: Date = new Date()): boolean {
  if (!isValidYmd(ymd)) return false;
  return ymd.trim() > toLocalDateKey(now);
}

export function parseStrictNumber(raw: string): number | null {
  const clean = raw.trim();
  if (!STRICT_NUMBER_PATTERN.test(clean)) return null;
  const n = Number(clean);
  return Number.isFinite(n) ? n : null;
}

export function toLocalDateKey(input: Date | string | number): string {
  const d = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getStartOfLocalDay(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function parseLocalDate(dob: string): Date {
  const parts = dob.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return new Date();
  }
  return new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
}

export function getBabyAgeBreakdown(dob: string, now: Date = new Date()) {
  const birth = parseLocalDate(dob);
  const diffMs = Math.max(0, now.getTime() - birth.getTime());
  const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const totalWeeks = Math.floor(totalDays / 7);

  let months =
    (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  if (now.getDate() < birth.getDate()) {
    months -= 1;
  }
  months = Math.max(0, months);

  const monthAnchor = new Date(birth.getFullYear(), birth.getMonth() + months, birth.getDate());
  const remDays = Math.max(
    0,
    Math.floor((now.getTime() - monthAnchor.getTime()) / (1000 * 60 * 60 * 24))
  );

  let label = '';
  if (totalDays === 0) {
    label = 'Newborn (Day 1)';
  } else if (totalDays < 14) {
    label = `${totalDays} ${totalDays === 1 ? 'day' : 'days'} old`;
  } else if (months < 2) {
    const extraDays = totalDays % 7;
    label = extraDays > 0 ? `${totalWeeks}w ${extraDays}d old` : `${totalWeeks} weeks old`;
  } else if (months < 24) {
    const weeks = Math.floor(remDays / 7);
    label = weeks > 0 ? `${months}m ${weeks}w old` : `${months} months old`;
  } else {
    const years = Math.floor(months / 12);
    const remMonths = months % 12;
    label = remMonths > 0 ? `${years}y ${remMonths}m old` : `${years} years old`;
  }

  return {
    totalDays,
    totalWeeks,
    months,
    remDays,
    label,
  };
}

export function getStageForAgeMonths(months: number): AgeStageInfo {
  const clamped = Math.max(0, months);
  for (const stage of AGE_STAGES) {
    if (clamped >= stage.minMonths && clamped < stage.maxMonths) {
      return stage;
    }
  }
  return AGE_STAGES[AGE_STAGES.length - 1];
}

export function getStageById(stageId: AgeStageId): AgeStageInfo {
  return AGE_STAGES.find((s) => s.id === stageId) ?? AGE_STAGES[0];
}

export function getDefaultFeedIntervalMins(ageMonths: number, totalDays: number): number {
  if (totalDays < 30) return 150; // 2.5 hrs newborn
  if (ageMonths < 3) return 180; // 3 hrs
  if (ageMonths < 6) return 210; // 3.5 hrs
  if (ageMonths < 9) return 240; // 4 hrs
  return 270; // 4.5 hrs alongside solids
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  if (mins > 0) {
    return `${mins}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${secs}s`;
}

export function formatTimerClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatElapsedSince(isoTimestamp: string, now: Date = new Date()): string {
  const ts = new Date(isoTimestamp).getTime();
  if (!Number.isFinite(ts)) return '--';
  const diffMins = Math.max(0, Math.floor((now.getTime() - ts) / 60000));
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const hrs = Math.floor(diffMins / 60);
  const mins = diffMins % 60;
  return mins > 0 ? `${hrs}h ${mins}m ago` : `${hrs}h ago`;
}

export function formatVolume(volumeMl: number, unit: 'ml' | 'oz'): string {
  if (unit === 'oz') {
    const oz = volumeMl / ML_PER_OZ;
    return `${oz.toFixed(1)} oz`;
  }
  return `${Math.round(volumeMl)} ml`;
}

export function formatTimeShort(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return '--';
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatDayHeading(dateKey: string, todayKey: string = toLocalDateKey(new Date())): string {
  if (dateKey === todayKey) return 'Today';
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (dateKey === toLocalDateKey(yesterday)) return 'Yesterday';
  const date = parseLocalDate(dateKey);
  return date.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
}
