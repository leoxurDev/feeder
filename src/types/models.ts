import type { AppLanguage } from '@/i18n/translations';

export type Gender = 'girl' | 'boy' | 'neutral';

export type FeedMode = 'breast' | 'formula' | 'expressed' | 'mixed';

export type DietPreference = 'veg' | 'eggetarian' | 'non_veg';

export type RegionPreference = 'south_india' | 'north_india' | 'both';

export type ThemeMode = 'system' | 'day' | 'night';

export type VolumeUnit = 'ml' | 'oz';

export type FeedType = 'breast' | 'formula' | 'expressed';

export type BreastSide = 'left' | 'right';

export type UtensilType = 'breast' | 'bottle' | 'paladai' | 'katori_spoon';

export type SpitUpLevel = 'none' | 'mild' | 'heavy';

export type BabyMood = 'calm' | 'sleepy' | 'fussy';

export type DiaperType = 'wet' | 'dirty' | 'both';

export type MealSlot = 'morning' | 'mid_morning' | 'lunch' | 'evening' | 'dinner';

export type FoodTexture = 'liquid' | 'puree' | 'mashed' | 'finger_food' | 'family_meal';

export type Allergen =
  | 'dairy'
  | 'egg'
  | 'fish'
  | 'peanut'
  | 'tree_nut'
  | 'gluten'
  | 'soy'
  | 'sesame';

export type FoodReaction = 'none' | 'mild' | 'consult_doctor';

export type FoodPreference = 'loved' | 'okay' | 'disliked';

export type AgeStageId =
  | '0-6m'
  | '6-7m'
  | '7-9m'
  | '9-12m'
  | '12-18m'
  | '18-24m'
  | '24-36m'
  | '36-48m';

export interface BabyProfile {
  id: string;
  name: string;
  dob: string; // Local YYYY-MM-DD
  gender: Gender;
  birthWeightKg: number;
  primaryFeedMode: FeedMode;
  dietPreference: DietPreference;
  regionPreference?: RegionPreference;
  targetFeedIntervalMins?: number;
  createdAt: string;
  updatedAt: string;
}

export interface FeedLog {
  id: string;
  type: FeedType;
  startedAt: string; // ISO timestamp
  endedAt: string; // ISO timestamp
  leftSeconds: number;
  rightSeconds: number;
  lastSide?: BreastSide;
  volumeMl?: number;
  utensil: UtensilType;
  formulaNote?: string;
  burped: boolean;
  spitUp: SpitUpLevel;
  mood: BabyMood;
  note?: string;
}

export interface ActiveBreastTimer {
  isRunning: boolean;
  activeSide: BreastSide;
  segmentStartedAt: number | null; // epoch ms when current running side started
  sessionStartedAt: number; // epoch ms when the entire session started
  leftAccumulatedSeconds: number;
  rightAccumulatedSeconds: number;
  draftBurped?: boolean;
  draftSpitUp?: SpitUpLevel;
  draftMood?: BabyMood;
  draftNote?: string;
}

export interface DiaperLog {
  id: string;
  type: DiaperType;
  loggedAt: string; // ISO timestamp
  note?: string;
}

export interface GrowthEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  lengthCm?: number;
  headCm?: number;
  note?: string;
}

export interface NutritionInfo {
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  ironMg: number;
  calciumMg: number;
  zincMg: number;
  potassiumMg: number;
  vitaminAMcg: number;
  vitaminCMg: number;
  vitaminDMcg: number;
  vitaminB12Mcg: number;
  folateMcg: number;
  omega3Note: string;
}

export interface FoodItem {
  id: string;
  name: string;
  localNames: string;
  regionTag: 'Pan-India' | 'South India' | 'North India' | 'West India' | 'East India';
  stageIds: AgeStageId[];
  minAgeMonths: number;
  maxAgeMonths: number;
  dietType: DietPreference;
  mealSlots: MealSlot[];
  texture: FoodTexture;
  servingSize: string;
  nutrition: NutritionInfo;
  ingredients: string[];
  prepSteps: string[];
  allergens: Allergen[];
  chokingSafetyNote: string;
  avoidUnder12m?: string;
  highlightTag: string;
  isMomRecoveryFood?: boolean;
}

export interface TriedFoodRecord {
  foodId: string;
  firstTriedAt: string;
  daysTried: number;
  reaction: FoodReaction;
  preference: FoodPreference;
  notes?: string;
}

export interface MealLog {
  id: string;
  foodId: string;
  slot: MealSlot;
  loggedAt: string;
  dateKey: string; // Local YYYY-MM-DD
}

export type GuideCategory =
  | 'where_to_feed'
  | 'how_to_feed'
  | 'newborn_care'
  | 'utensils_hygiene'
  | 'cues_rhythm'
  | 'myth_vs_fact'
  | 'red_flags';

export interface GuideSection {
  heading: string;
  bullets: string[];
}

export interface MythFactItem {
  myth: string;
  fact: string;
}

export interface FeedingGuideTopic {
  id: string;
  category: GuideCategory;
  title: string;
  subtitle: string;
  icon: string; // key mapped in AppIcon
  minAgeMonths: number;
  maxAgeMonths: number;
  readMinutes: number;
  keyTakeaway: string;
  heroImageKey?: 'diaper';
  sections: GuideSection[];
  myths?: MythFactItem[];
  sourceNote: string;
}

export interface AgeStageInfo {
  id: AgeStageId;
  label: string;
  shortLabel: string;
  minMonths: number;
  maxMonths: number;
  title: string;
  summary: string;
  milkGuidance: string;
  mealsPerDay: string;
  keyNutrients: string[];
  safetyRules: string[];
  dailyTarget: {
    caloriesKcal: number;
    proteinG: number;
    ironMg: number;
    calciumMg: number;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  isRedFlagWarning?: boolean;
  isError?: boolean;
  retryText?: string;
  errorCode?: string;
}

export type VaccinePriority = 'essential' | 'recommended' | 'optional';

export type VaccineStatus = 'given' | 'overdue' | 'due_soon' | 'upcoming';

export type VaccineReaction = 'none' | 'mild_fever' | 'sore_spot' | 'fussy' | 'consult_doctor';

export interface VaccineScheduleItem {
  id: string;
  name: string;
  shortName: string;
  stageLabel: string;
  dueDaysFromBirth: number;
  windowEndDays: number;
  protectsAgainst: string;
  importance: string;
  route: string;
  priority: VaccinePriority;
  uipAvailable: boolean;
}

export interface VaccineRecord {
  vaccineId: string;
  givenDate: string; // YYYY-MM-DD
  clinicNote?: string;
  reaction?: VaccineReaction;
  batchNote?: string;
}

export type WidgetId =
  | 'next_feed'
  | 'nursing_timer'
  | 'milk_balance'
  | 'diapers'
  | 'vaccines'
  | 'mom_care'
  | 'meals'
  | 'growth';

export type WidgetSize = 'small' | 'medium' | 'large';

export interface WidgetPreference {
  id: WidgetId;
  enabled: boolean;
  size: WidgetSize;
}

export interface AppSettings {
  themeMode: ThemeMode;
  volumeUnit: VolumeUnit;
  language: AppLanguage;
  feedRemindersEnabled: boolean;
  vitD3ReminderEnabled: boolean;
  vitD3ReminderHour: number;
  vitD3ReminderMinute: number;
  geminiModelId: string;
  isDemoDataLoaded: boolean;
  hasCompletedTour?: boolean;
  diaperTrackingEnabled?: boolean;
  vaccineTrackingEnabled?: boolean;
  vaccineRemindersEnabled?: boolean;
  widgetPrefs?: WidgetPreference[];
}

export interface DailyChecklist {
  dateKey: string; // Local YYYY-MM-DD
  vitD3Given: boolean;
  ironDropsGiven: boolean;
  momWaterGlasses?: number;
  momMealTaken?: boolean;
  momStretched?: boolean;
  momRested?: boolean;
}

export interface AppDataBackup {
  schemaVersion: number;
  exportedAt: string;
  appName: 'Poshan' | 'Nourish';
  profile: BabyProfile | null;
  feedLogs: FeedLog[];
  diaperLogs: DiaperLog[];
  growthLogs: GrowthEntry[];
  mealLogs: MealLog[];
  triedFoods: Record<string, TriedFoodRecord>;
  checklists: Record<string, DailyChecklist>;
  settings: AppSettings;
  chatMessages: ChatMessage[];
  bookmarkedGuideIds?: string[];
  vaccineRecords?: Record<string, VaccineRecord>;
}

export interface WeeklyPlanDay {
  dayIndex: number; // 0 = Mon ... 6 = Sun
  dayLabel: string;
  slots: Partial<Record<MealSlot, string>>; // foodId
}
