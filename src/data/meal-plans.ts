import { INDIAN_FOODS } from '@/data/foods';
import type {
  AgeStageId,
  DietPreference,
  FoodItem,
  MealSlot,
  RegionPreference,
  WeeklyPlanDay,
} from '@/types/models';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function isFoodAllowedForDiet(food: FoodItem, diet: DietPreference): boolean {
  if (diet === 'veg') return food.dietType === 'veg';
  if (diet === 'eggetarian') return food.dietType === 'veg' || food.dietType === 'eggetarian';
  return true;
}

export function isFoodAllowedForRegion(food: FoodItem, region: RegionPreference): boolean {
  if (region === 'both') return true;
  if (food.regionTag === 'Pan-India') return true;
  if (region === 'south_india') {
    return food.regionTag === 'South India' || food.regionTag === 'East India';
  }
  return food.regionTag === 'North India' || food.regionTag === 'West India';
}

export function getFoodsForStage(
  stageId: AgeStageId,
  diet: DietPreference,
  region: RegionPreference = 'both'
): FoodItem[] {
  const exact = INDIAN_FOODS.filter(
    (f) =>
      f.stageIds.includes(stageId) &&
      isFoodAllowedForDiet(f, diet) &&
      isFoodAllowedForRegion(f, region)
  );
  if (exact.length >= 3) return exact;

  // Fall back to stage + diet across all regions so planner is never sparse
  const stageOnly = INDIAN_FOODS.filter(
    (f) => f.stageIds.includes(stageId) && isFoodAllowedForDiet(f, diet)
  );
  if (stageOnly.length >= 3) return stageOnly;

  return INDIAN_FOODS.filter((f) => isFoodAllowedForDiet(f, diet));
}

export function buildWeeklyMealPlan(
  stageId: AgeStageId,
  diet: DietPreference,
  swapSeed = 0,
  region: RegionPreference = 'both'
): WeeklyPlanDay[] {
  const pool = getFoodsForStage(stageId, diet, region);
  const slotOrder: MealSlot[] = ['morning', 'mid_morning', 'lunch', 'evening', 'dinner'];

  return DAY_LABELS.map((dayLabel, dayIndex) => {
    const slots: Partial<Record<MealSlot, string>> = {};
    slotOrder.forEach((slot, slotIdx) => {
      const candidates = pool.filter((f) => f.mealSlots.includes(slot));
      const source = candidates.length > 0 ? candidates : pool;
      if (source.length > 0) {
        const pick = source[(dayIndex + slotIdx + swapSeed) % source.length];
        slots[slot] = pick.id;
      }
    });
    return {
      dayIndex,
      dayLabel,
      slots,
    };
  });
}

export function getFoodById(foodId: string): FoodItem | undefined {
  return INDIAN_FOODS.find((f) => f.id === foodId);
}
