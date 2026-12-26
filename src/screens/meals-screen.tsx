import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { buildKitchenPrompt, PantrySheet } from '@/components/pantry/pantry-sheet';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ClearableInput } from '@/components/ui/clearable-input';
import { EmptyState } from '@/components/ui/empty-state';
import { KeyboardScreen } from '@/components/ui/keyboard-screen';
import { SegmentedTabs } from '@/components/ui/segmented-tabs';
import { ToastBanner } from '@/components/ui/toast-banner';
import { BottomTabInset, MaxContentWidth, Radius, Spacing, type ThemePalette } from '@/constants/theme';
import { INDIAN_FOODS, MEAL_SLOT_LABELS, TEXTURE_LABELS } from '@/data/foods';
import { getMealImageSource } from '@/data/meal-images';
import {
  buildWeeklyMealPlan,
  getFoodById,
  getFoodsForStage,
  isFoodAllowedForDiet,
  isFoodAllowedForRegion,
} from '@/data/meal-plans';
import { useTheme } from '@/hooks/use-theme';
import { useApp, useT } from '@/store/app-context';
import type { AgeStageId, DietPreference, FoodItem, MealSlot, RegionPreference } from '@/types/models';
import {
  AGE_STAGES,
  getBabyAgeBreakdown,
  getStageById,
  getStageForAgeMonths,
  toLocalDateKey,
} from '@/utils/baby-age';

const DAY_INITIALS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function getCategoryVisual(
  food: FoodItem,
  theme: ThemePalette
): { icon: AppIconName; bg: string; fg: string } {
  if (food.dietType === 'non_veg') {
    return { icon: 'heart', bg: theme.nonVegSoft, fg: theme.nonVegText };
  }
  if (food.dietType === 'eggetarian') {
    return { icon: 'sun', bg: theme.eggSoft, fg: theme.eggText };
  }
  if (food.texture === 'puree' || food.texture === 'liquid') {
    return { icon: 'drop', bg: theme.infoSoft, fg: theme.infoText };
  }
  if (food.texture === 'finger_food') {
    return { icon: 'sparkles', bg: theme.lavenderSoft, fg: theme.lavenderText };
  }
  return { icon: 'meals', bg: theme.vegSoft, fg: theme.vegText };
}

function getDietShortLabel(diet: FoodItem['dietType']): string {
  if (diet === 'veg') return 'Veg';
  if (diet === 'eggetarian') return 'Egg';
  return 'Non-Veg';
}

export function MealsScreenBody() {
  const theme = useTheme();
  const router = useRouter();
  const t = useT();
  const {
    profile,
    triedFoods,
    mealLogs,
    logMeal,
    removeMealLog,
    restoreMealLog,
    queueChatPrompt,
  } = useApp();

  const age = profile ? getBabyAgeBreakdown(profile.dob) : { months: 0 };
  const currentBabyStage = getStageForAgeMonths(age.months);

  const [selectedStageId, setSelectedStageId] = useState<AgeStageId>(currentBabyStage.id);
  const [regionFilter, setRegionFilter] = useState<RegionPreference>(
    profile?.regionPreference ?? 'both'
  );
  const [dietFilter, setDietFilter] = useState<'all' | DietPreference>(
    profile?.dietPreference ?? 'all'
  );
  const [triedFilter, setTriedFilter] = useState<'all' | 'new' | 'tried' | 'watch'>('all');
  const [viewMode, setViewMode] = useState<'plan' | 'dishes' | 'saved'>('dishes');
  const [slotFilter, setSlotFilter] = useState<'all' | MealSlot>('all');
  const [query, setQuery] = useState('');
  const [dayIdx, setDayIdx] = useState(0);
  const [swapSeed, setSwapSeed] = useState(0);
  const [slotOffsets, setSlotOffsets] = useState<Record<string, number>>({});
  const [showStageSheet, setShowStageSheet] = useState(false);
  const [showFilterSheet, setShowFilterSheet] = useState(false);
  const [showPantry, setShowPantry] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    undo?: () => void;
    tone?: 'success' | 'info' | 'warning';
  } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const stage = getStageById(selectedStageId);
  const effectiveDiet: DietPreference =
    dietFilter === 'all' ? (profile?.dietPreference ?? 'non_veg') : dietFilter;

  const activeFilterCount =
    (regionFilter !== 'both' ? 1 : 0) +
    (dietFilter !== 'all' ? 1 : 0) +
    (slotFilter !== 'all' ? 1 : 0) +
    (triedFilter !== 'all' ? 1 : 0);

  const filteredFoods = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INDIAN_FOODS.filter((food) => {
      if (!food.stageIds.includes(selectedStageId)) return false;
      if (!isFoodAllowedForRegion(food, regionFilter)) return false;
      if (dietFilter !== 'all' && !isFoodAllowedForDiet(food, dietFilter)) return false;
      if (slotFilter !== 'all' && !food.mealSlots.includes(slotFilter)) return false;
      const tried = triedFoods[food.id];
      if (triedFilter === 'new' && tried) return false;
      if (triedFilter === 'tried' && !tried) return false;
      if (triedFilter === 'watch' && (!tried || tried.reaction === 'none')) return false;
      if (
        q &&
        !`${food.name} ${food.localNames} ${food.highlightTag} ${food.regionTag}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dietFilter, query, regionFilter, selectedStageId, slotFilter, triedFilter, triedFoods]);

  const weeklyPlan = useMemo(
    () => buildWeeklyMealPlan(selectedStageId, effectiveDiet, swapSeed, regionFilter),
    [effectiveDiet, regionFilter, selectedStageId, swapSeed]
  );

  const stagePool = useMemo(
    () => getFoodsForStage(selectedStageId, effectiveDiet, regionFilter),
    [effectiveDiet, regionFilter, selectedStageId]
  );

  const todayKey = toLocalDateKey(new Date());
  const todayMealLogs = useMemo(
    () => mealLogs.filter((m) => m.dateKey === todayKey),
    [mealLogs, todayKey]
  );

  const todayLoggedNutrients = useMemo(() => {
    const totals = { kcal: 0, protein: 0, iron: 0, calcium: 0, b12: 0 };
    todayMealLogs.forEach((m) => {
      const f = getFoodById(m.foodId);
      if (!f) return;
      totals.kcal += f.nutrition.caloriesKcal;
      totals.protein += f.nutrition.proteinG;
      totals.iron += f.nutrition.ironMg;
      totals.calcium += f.nutrition.calciumMg;
      totals.b12 += f.nutrition.vitaminB12Mcg;
    });
    return totals;
  }, [todayMealLogs]);

  const loggedBySlotFood = useMemo(() => {
    const map = new Map<string, string>();
    todayMealLogs.forEach((m) => map.set(`${m.slot}_${m.foodId}`, m.id));
    return map;
  }, [todayMealLogs]);

  const triedList = useMemo(() => {
    return Object.values(triedFoods)
      .map((rec) => ({ rec, food: getFoodById(rec.foodId) }))
      .filter((x): x is { rec: typeof x.rec; food: FoodItem } => !!x.food)
      .sort((a, b) => b.rec.firstTriedAt.localeCompare(a.rec.firstTriedAt));
  }, [triedFoods]);

  const lovedCount = triedList.filter((x) => x.rec.preference === 'loved').length;
  const watchCount = triedList.filter((x) => x.rec.reaction !== 'none').length;

  const todayWeekdayIdx = (new Date().getDay() + 6) % 7;
  const isTodayPlan = dayIdx === todayWeekdayIdx;

  const activeDay = weeklyPlan[dayIdx] ?? weeklyPlan[0];
  const getFoodForSlot = (slot: MealSlot) => {
    const baseId = activeDay?.slots[slot];
    const offsetKey = `${dayIdx}_${slot}`;
    const offset = slotOffsets[offsetKey] ?? 0;
    if (offset === 0 && baseId) return getFoodById(baseId);
    const candidates = stagePool.filter((f) => f.mealSlots.includes(slot));
    const list = candidates.length > 0 ? candidates : stagePool;
    if (list.length === 0) return undefined;
    return list[(dayIdx + offset) % list.length];
  };

  const dayTotals = useMemo(() => {
    const totals = { calories: 0, protein: 0, iron: 0, calcium: 0, b12: 0 };
    (['morning', 'mid_morning', 'lunch', 'evening', 'dinner'] as MealSlot[]).forEach((slot) => {
      const food = getFoodForSlot(slot);
      if (!food) return;
      totals.calories += food.nutrition.caloriesKcal;
      totals.protein += food.nutrition.proteinG;
      totals.iron += food.nutrition.ironMg;
      totals.calcium += food.nutrition.calciumMg;
      totals.b12 += food.nutrition.vitaminB12Mcg;
    });
    return totals;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDay, dayIdx, slotOffsets, stagePool]);

  const flashToast = (
    message: string,
    undo?: () => void,
    tone: 'success' | 'info' | 'warning' = 'success'
  ) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, undo, tone });
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  };

  const handleQuickLog = (food: FoodItem, slot?: MealSlot) => {
    const targetSlot = slot ?? food.mealSlots[0] ?? 'lunch';
    const created = logMeal(food.id, targetSlot);
    flashToast(`Logged ${food.name}`, () => removeMealLog(created.id), 'success');
  };

  const resetAllFilters = () => {
    setRegionFilter('both');
    setDietFilter('all');
    setSlotFilter('all');
    setTriedFilter('all');
    setQuery('');
  };

  const handlePantryItems = (items: string[]) => {
    queueChatPrompt(buildKitchenPrompt(items, profile));
    router.push('/chat');
  };

  const getDietDotColor = (diet: FoodItem['dietType']) =>
    diet === 'veg' ? theme.veg : diet === 'eggetarian' ? theme.egg : theme.nonVeg;

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardScreen>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[styles.scrollContent, { paddingBottom: BottomTabInset + 56 }]}>
          <View style={styles.inner}>
            {/* Compact 1-Line Header + Pantry Pill */}
            <View style={styles.headerRow}>
              <ThemedText type="title" style={{ flex: 1 }}>
                {t.tabMeals}
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open pantry recipe picker"
                onPress={() => setShowPantry(true)}
                style={[styles.pantryPill, { backgroundColor: theme.eggSoft }]}>
                <AppIcon name="sparkles" size={14} color={theme.eggText} />
                <ThemedText type="caption" style={{ color: theme.eggText, fontWeight: '700' }}>
                  Pantry
                </ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="View stage guide"
                hitSlop={6}
                onPress={() => setShowStageSheet(true)}
                style={[styles.headerInfoBtn, { backgroundColor: theme.backgroundElement }]}>
                <AppIcon name="info" size={17} color={theme.textSecondary} />
              </Pressable>
            </View>

            {/* Horizontal Stage Selector + Slim 1-Line Stage Summary */}
            <View style={{ gap: Spacing.two }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.hScroll}>
                {AGE_STAGES.map((st) => (
                  <Chip
                    key={st.id}
                    label={st.id === currentBabyStage.id ? `${st.shortLabel} ★` : st.shortLabel}
                    selected={selectedStageId === st.id}
                    onPress={() => setSelectedStageId(st.id)}
                    tone={st.id === '0-6m' ? 'primary' : 'veg'}
                  />
                ))}
              </ScrollView>

              <Pressable
                accessibilityRole="button"
                onPress={() => setShowStageSheet(true)}
                style={[
                  styles.stagePill,
                  {
                    backgroundColor:
                      selectedStageId === '0-6m' ? theme.primarySoft : theme.vegSoft,
                  },
                ]}>
                <AppIcon
                  name="shield"
                  size={14}
                  color={selectedStageId === '0-6m' ? theme.primaryText : theme.vegText}
                />
                <ThemedText
                  type="caption"
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    color: selectedStageId === '0-6m' ? theme.primaryText : theme.vegText,
                    fontWeight: '600',
                  }}>
                  {stage.mealsPerDay} · {stage.safetyRules[0] ?? stage.title}
                </ThemedText>
                <ThemedText
                  type="caption"
                  style={{
                    color: selectedStageId === '0-6m' ? theme.primaryText : theme.vegText,
                    fontWeight: '700',
                  }}>
                  Guide ▸
                </ThemedText>
              </Pressable>
            </View>

            {/* Shared Pill Segmented Tabs: Today Plan | Dishes | Saved */}
            <SegmentedTabs
              items={[
                { id: 'plan', label: 'Today Plan', icon: 'calendar' },
                { id: 'dishes', label: 'Dishes', icon: 'meals' },
                {
                  id: 'saved',
                  label: todayMealLogs.length > 0 ? `Saved (${todayMealLogs.length})` : 'Saved',
                  icon: 'bookmark',
                },
              ]}
              selectedId={viewMode}
              onSelect={setViewMode}
            />

            {viewMode === 'dishes' ? (
              <View style={{ gap: Spacing.three }}>
                {/* Search + Filter Sheet Button Row */}
                <View style={styles.searchRow}>
                  <View style={{ flex: 1 }}>
                    <ClearableInput
                      value={query}
                      onChangeText={setQuery}
                      surfaceTone="surface"
                      leadingIcon="search"
                      placeholder="Search millet, egg, paneer, fish..."
                    />
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Open meal filters"
                    onPress={() => setShowFilterSheet(true)}
                    style={[
                      styles.filterBtn,
                      {
                        backgroundColor:
                          activeFilterCount > 0 ? theme.primarySoft : theme.surface,
                        borderColor: activeFilterCount > 0 ? theme.primary : theme.border,
                      },
                    ]}>
                    <AppIcon
                      name="filter"
                      size={17}
                      color={activeFilterCount > 0 ? theme.primaryText : theme.textSecondary}
                    />
                    {activeFilterCount > 0 ? (
                      <View style={[styles.filterCountBadge, { backgroundColor: theme.primary }]}>
                        <ThemedText type="caption" style={{ color: theme.onTint, fontWeight: '700', fontSize: 11 }}>
                          {activeFilterCount}
                        </ThemedText>
                      </View>
                    ) : null}
                  </Pressable>
                </View>

                {/* Active Filter Pills (only when customized) */}
                {activeFilterCount > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.hScroll}>
                    {regionFilter !== 'both' ? (
                      <Chip
                        label={`${regionFilter === 'south_india' ? t.regionSouth : t.regionNorth} ×`}
                        selected
                        tone={regionFilter === 'south_india' ? 'veg' : 'egg'}
                        onPress={() => setRegionFilter('both')}
                      />
                    ) : null}
                    {dietFilter !== 'all' ? (
                      <Chip
                        label={`${getDietShortLabel(dietFilter)} ×`}
                        selected
                        tone={
                          dietFilter === 'veg'
                            ? 'veg'
                            : dietFilter === 'eggetarian'
                              ? 'egg'
                              : 'nonVeg'
                        }
                        onPress={() => setDietFilter('all')}
                      />
                    ) : null}
                    {slotFilter !== 'all' ? (
                      <Chip
                        label={`${MEAL_SLOT_LABELS[slotFilter]} ×`}
                        selected
                        tone="info"
                        onPress={() => setSlotFilter('all')}
                      />
                    ) : null}
                    {triedFilter !== 'all' ? (
                      <Chip
                        label={`${triedFilter === 'new' ? 'New' : triedFilter === 'tried' ? 'Tried' : 'Watch'} ×`}
                        selected
                        tone={triedFilter === 'watch' ? 'nonVeg' : 'lavender'}
                        onPress={() => setTriedFilter('all')}
                      />
                    ) : null}
                  </ScrollView>
                ) : null}

                {/* 2-Column Photo-Forward Grid */}
                {filteredFoods.length === 0 ? (
                  <EmptyState
                    icon="meals"
                    title="No dishes match these filters"
                    description="Try clearing filters or switching to another age stage."
                    actionTitle="Reset all filters"
                    onAction={resetAllFilters}
                  />
                ) : (
                  <View style={styles.dishGrid}>
                    {filteredFoods.map((food) => {
                      const tried = triedFoods[food.id];
                      const dotColor = getDietDotColor(food.dietType);
                      const catVisual = getCategoryVisual(food, theme);
                      return (
                        <View
                          key={food.id}
                          style={[
                            styles.dishTile,
                            {
                              backgroundColor: theme.surface,
                              borderColor: theme.border,
                            },
                          ]}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`View recipe for ${food.name}`}
                            onPress={() => router.push(`/meal/${food.id}`)}
                            style={({ pressed }) => ({ opacity: pressed ? 0.9 : 1 })}>
                            <View style={styles.dishImageWrap}>
                              <Image
                                source={getMealImageSource(food)}
                                contentFit="cover"
                                transition={200}
                                style={[styles.dishImage, { backgroundColor: theme.backgroundElement }]}
                              />
                              {/* Diet dot + category marker */}
                              <View style={styles.cornerTopLeft}>
                                <View
                                  style={[
                                    styles.dietDotWrap,
                                    { backgroundColor: theme.surface },
                                  ]}>
                                  <View style={[styles.dietDot, { backgroundColor: dotColor }]} />
                                </View>
                                <View style={[styles.catBadge, { backgroundColor: catVisual.bg }]}>
                                  <AppIcon name={catVisual.icon} size={11} color={catVisual.fg} />
                                </View>
                              </View>

                              {/* Texture Pill */}
                              <View style={styles.texturePillWrap}>
                                <View
                                  style={[
                                    styles.texturePill,
                                    { backgroundColor: 'rgba(26, 20, 16, 0.72)' },
                                  ]}>
                                  <ThemedText type="caption" style={styles.texturePillText} numberOfLines={1}>
                                    {TEXTURE_LABELS[food.texture]}
                                  </ThemedText>
                                </View>
                                {tried ? (
                                  <View
                                    style={[
                                      styles.triedDot,
                                      {
                                        backgroundColor:
                                          tried.reaction === 'none' ? theme.veg : theme.danger,
                                      },
                                    ]}>
                                    <AppIcon
                                      name={tried.reaction === 'none' ? 'check' : 'warning'}
                                      size={10}
                                      color={theme.onTint}
                                    />
                                  </View>
                                ) : null}
                              </View>
                            </View>

                            <View style={styles.dishMeta}>
                              <ThemedText type="smallBold" numberOfLines={2} style={{ minHeight: 38 }}>
                                {food.name}
                              </ThemedText>
                              <ThemedText
                                type="caption"
                                themeColor="textSecondary"
                                numberOfLines={1}
                                style={{ fontVariant: ['tabular-nums'] }}>
                                {food.nutrition.caloriesKcal} kcal · {food.nutrition.ironMg}mg Fe
                              </ThemedText>
                            </View>
                          </Pressable>

                          {/* Quick + log button as sibling Pressable (no nested stopPropagation) */}
                          {!food.isMomRecoveryFood ? (
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`Quick log ${food.name}`}
                              hitSlop={6}
                              onPress={() => handleQuickLog(food)}
                              style={[styles.quickPlusBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                              <AppIcon name="plus" size={17} color={theme.primaryText} />
                            </Pressable>
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            ) : null}

            {viewMode === 'plan' ? (
              <View style={{ gap: Spacing.three }}>
                {/* Compact M-S Day Bubbles + Shuffle */}
                <View style={styles.planTopRow}>
                  <View style={styles.dayBubbles}>
                    {weeklyPlan.map((d, idx) => {
                      const active = dayIdx === d.dayIndex;
                      return (
                        <Pressable
                          key={d.dayIndex}
                          accessibilityRole="button"
                          accessibilityLabel={`Show ${d.dayLabel} plan`}
                          onPress={() => setDayIdx(d.dayIndex)}
                          style={[
                            styles.dayBubble,
                            {
                              backgroundColor: active ? theme.primary : theme.surface,
                              borderColor: active ? theme.primary : theme.border,
                            },
                          ]}>
                          <ThemedText
                            type="caption"
                            style={{
                              color: active ? theme.onTint : theme.textSecondary,
                              fontWeight: '700',
                            }}>
                            {DAY_INITIALS[idx] ?? d.dayLabel[0]}
                          </ThemedText>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Shuffle weekly plan"
                    hitSlop={6}
                    onPress={() => setSwapSeed((s) => s + 1)}
                    style={[styles.shuffleBtn, { backgroundColor: theme.backgroundElement }]}>
                    <AppIcon name="swap" size={16} color={theme.primaryText} />
                  </Pressable>
                </View>

                {/* 2x2 Logged vs Planned Mini Progress Bars */}
                <Card style={{ gap: Spacing.two }}>
                  <View style={styles.headerRow}>
                    <ThemedText type="smallBold" style={{ flex: 1 }}>
                      {isTodayPlan ? 'Today · Logged vs Planned' : `${activeDay?.dayLabel ?? 'Day'} · Planned (${getDietShortLabel(effectiveDiet)})`}
                    </ThemedText>
                    <ThemedText type="caption" themeColor="textMuted">
                      B12 {dayTotals.b12.toFixed(1)} mcg
                    </ThemedText>
                  </View>
                  <View style={styles.miniBarsGrid}>
                    <MiniTargetBar
                      label="Energy"
                      logged={isTodayPlan ? todayLoggedNutrients.kcal : 0}
                      planned={dayTotals.calories}
                      target={stage.dailyTarget.caloriesKcal}
                      unit="kcal"
                      showLogged={isTodayPlan}
                      color={theme.primary}
                    />
                    <MiniTargetBar
                      label="Protein"
                      logged={isTodayPlan ? todayLoggedNutrients.protein : 0}
                      planned={dayTotals.protein}
                      target={stage.dailyTarget.proteinG}
                      unit="g"
                      showLogged={isTodayPlan}
                      color={theme.veg}
                    />
                    <MiniTargetBar
                      label="Iron"
                      logged={isTodayPlan ? todayLoggedNutrients.iron : 0}
                      planned={dayTotals.iron}
                      target={stage.dailyTarget.ironMg}
                      unit="mg"
                      showLogged={isTodayPlan}
                      color={theme.nonVeg}
                    />
                    <MiniTargetBar
                      label="Calcium"
                      logged={isTodayPlan ? todayLoggedNutrients.calcium : 0}
                      planned={dayTotals.calcium}
                      target={stage.dailyTarget.calciumMg}
                      unit="mg"
                      showLogged={isTodayPlan}
                      color={theme.info}
                    />
                  </View>
                </Card>

                {/* Timeline Slot Cards */}
                {(['morning', 'mid_morning', 'lunch', 'evening', 'dinner'] as MealSlot[]).map(
                  (slot) => {
                    const food = getFoodForSlot(slot);
                    if (!food) return null;
                    const slotKey = `${slot}_${food.id}`;
                    const loggedId = loggedBySlotFood.get(slotKey);
                    const done = !!loggedId;
                    const offsetKey = `${dayIdx}_${slot}`;
                    return (
                      <Card key={slot} style={styles.planCard}>
                        <View style={styles.rowBetween}>
                          <Badge label={MEAL_SLOT_LABELS[slot]} tone="neutral" />
                          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                            <Pressable
                              accessibilityRole="button"
                              hitSlop={6}
                              onPress={() =>
                                setSlotOffsets((prev) => ({
                                  ...prev,
                                  [offsetKey]: (prev[offsetKey] ?? 0) + 1,
                                }))
                              }
                              style={[styles.swapBtn, { backgroundColor: theme.backgroundElement }]}>
                              <AppIcon name="swap" size={13} color={theme.textSecondary} />
                              <ThemedText type="caption" themeColor="textSecondary">
                                Swap
                              </ThemedText>
                            </Pressable>
                            {!food.isMomRecoveryFood ? (
                            <Pressable
                              accessibilityRole="button"
                              hitSlop={6}
                              onPress={() => {
                                if (done && loggedId) {
                                  const existing = mealLogs.find((m) => m.id === loggedId);
                                  removeMealLog(loggedId);
                                  if (existing) {
                                    flashToast(
                                      `Removed ${food.name}`,
                                      () => restoreMealLog(existing),
                                      'info'
                                    );
                                  }
                                } else {
                                  handleQuickLog(food, slot);
                                }
                              }}
                              style={[
                                styles.markBtn,
                                { backgroundColor: done ? theme.vegSoft : theme.primarySoft },
                              ]}>
                              <AppIcon
                                name={done ? 'checkCircle' : 'plus'}
                                size={14}
                                color={done ? theme.vegText : theme.primaryText}
                              />
                              <ThemedText
                                type="caption"
                                style={{
                                  color: done ? theme.vegText : theme.primaryText,
                                  fontWeight: '700',
                                }}>
                                {done ? 'Fed ✓' : 'Fed'}
                              </ThemedText>
                            </Pressable>
                            ) : (
                              <Badge label="For Mom" tone="egg" />
                            )}
                          </View>
                        </View>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => router.push(`/meal/${food.id}`)}
                          style={styles.planBodyRow}>
                          <Image
                            source={getMealImageSource(food)}
                            contentFit="cover"
                            transition={200}
                            style={[styles.planThumb, { backgroundColor: theme.backgroundElement }]}
                          />
                          <View style={{ flex: 1, gap: 2 }}>
                            <ThemedText type="headline">{food.name}</ThemedText>
                            <ThemedText type="caption" themeColor="textSecondary">
                              {getDietShortLabel(food.dietType)} · {food.nutrition.caloriesKcal} kcal · Iron{' '}
                              {food.nutrition.ironMg}mg
                            </ThemedText>
                          </View>
                          <AppIcon name="chevronRight" size={17} color={theme.textMuted} />
                        </Pressable>
                      </Card>
                    );
                  }
                )}
              </View>
            ) : null}

            {viewMode === 'saved' ? (
              <View style={{ gap: Spacing.three }}>
                {/* Today Logged Solids */}
                <Card tone="infoSoft" style={{ gap: Spacing.two }}>
                  <View style={styles.rowBetween}>
                    <ThemedText type="section" style={{ color: theme.infoText }}>
                      Today Logged ({todayMealLogs.length})
                    </ThemedText>
                    <ThemedText type="caption" style={{ color: theme.infoText, fontVariant: ['tabular-nums'] }}>
                      ~{Math.round(todayLoggedNutrients.kcal)} kcal · {todayLoggedNutrients.iron.toFixed(1)}mg Fe
                    </ThemedText>
                  </View>
                  {todayMealLogs.length === 0 ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {selectedStageId === '0-6m'
                        ? '0–6m is a milk-only stage for baby — meals shown here are nourishing ideas for mom.'
                        : 'Tap + on any dish or Fed in Today Plan to record today’s solids.'}
                    </ThemedText>
                  ) : (
                    todayMealLogs.map((m) => {
                      const f = getFoodById(m.foodId);
                      return (
                        <View key={m.id} style={styles.savedRow}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Open recipe for ${f?.name ?? m.foodId}`}
                            style={{ flex: 1 }}
                            onPress={() => f && router.push(`/meal/${f.id}`)}>
                            <ThemedText type="smallBold">{f?.name ?? m.foodId}</ThemedText>
                            <ThemedText type="caption" themeColor="textSecondary">
                              {MEAL_SLOT_LABELS[m.slot]}
                            </ThemedText>
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Remove ${f?.name ?? 'meal'} from today`}
                            hitSlop={8}
                            onPress={() => {
                              removeMealLog(m.id);
                              flashToast(
                                `Removed ${f?.name ?? 'meal'}`,
                                () => restoreMealLog(m),
                                'info'
                              );
                            }}>
                            <ThemedText type="caption" style={{ color: theme.dangerText, fontWeight: '700' }}>
                              Remove
                            </ThemedText>
                          </Pressable>
                        </View>
                      );
                    })
                  )}
                </Card>

                {/* Tried & 3-Day Tracker */}
                <Card style={{ gap: Spacing.two }}>
                  <View style={styles.rowBetween}>
                    <ThemedText type="section">3-Day Tracker</ThemedText>
                    <ThemedText type="caption" themeColor="textSecondary">
                      {lovedCount} loved · {triedList.length} tried · {watchCount} watch
                    </ThemedText>
                  </View>
                  {triedList.length === 0 ? (
                    <EmptyState
                      icon="bookmark"
                      title="No tried foods saved yet"
                      description="Open any dish and save Day 1–3 progress, preference, and reactions."
                    />
                  ) : (
                    triedList.map(({ rec, food }) => (
                      <Pressable
                        key={food.id}
                        accessibilityRole="button"
                        onPress={() => router.push(`/meal/${food.id}`)}
                        style={[styles.savedRow, { borderTopColor: theme.border, borderTopWidth: 1, paddingTop: Spacing.two }]}>
                        <Image
                          source={getMealImageSource(food)}
                          contentFit="cover"
                          style={[styles.savedThumb, { backgroundColor: theme.backgroundElement }]}
                        />
                        <View style={{ flex: 1, gap: 2 }}>
                          <ThemedText type="smallBold" numberOfLines={1}>
                            {food.name}
                          </ThemedText>
                          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                            <Badge
                              label={rec.preference === 'loved' ? 'Loved' : rec.preference === 'okay' ? 'Trying' : 'Disliked'}
                              tone={rec.preference === 'loved' ? 'veg' : rec.preference === 'okay' ? 'egg' : 'nonVeg'}
                            />
                            <Badge label={`Day ${rec.daysTried}/3`} tone="neutral" />
                            {rec.reaction !== 'none' ? <Badge label="Watch" tone="danger" /> : null}
                          </View>
                        </View>
                        <AppIcon name="chevronRight" size={16} color={theme.textMuted} />
                      </Pressable>
                    ))
                  )}
                </Card>
              </View>
            ) : null}

            <ThemedText type="caption" themeColor="textMuted" style={styles.disclaimer}>
              Nutrition values are approximate per serving (ICMR-NIN estimates). Discuss allergies and solids timing with your pediatrician.
            </ThemedText>
          </View>
        </ScrollView>
      </KeyboardScreen>

      {/* Stage Guide Sheet */}
      <Modal
        visible={showStageSheet}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowStageSheet(false)}>
        <SafeAreaView style={[styles.sheetSafe, { backgroundColor: theme.background }]}>
          <View style={[styles.sheetHeader, { borderBottomColor: theme.border }]}>
            <View style={{ flex: 1 }}>
              <ThemedText type="subtitle">{stage.label} Stage Guide</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {stage.mealsPerDay}
              </ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close stage guide"
              hitSlop={8}
              onPress={() => setShowStageSheet(false)}
              style={[styles.closeBtn, { backgroundColor: theme.backgroundElement }]}>
              <AppIcon name="close" size={20} color={theme.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.sheetBody}>
            <Card tone={selectedStageId === '0-6m' ? 'primarySoft' : 'vegSoft'} style={{ gap: Spacing.two }}>
              <ThemedText type="section">{stage.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {stage.summary}
              </ThemedText>
            </Card>
            <Card style={{ gap: Spacing.two }}>
              <ThemedText type="smallBold">Safety Checklist</ThemedText>
              {stage.safetyRules.map((rule) => (
                <View key={rule} style={styles.bulletRow}>
                  <AppIcon name="shield" size={15} color={theme.vegText} />
                  <ThemedText type="small" style={{ flex: 1 }}>
                    {rule}
                  </ThemedText>
                </View>
              ))}
            </Card>
            <Card tone="infoSoft" style={{ gap: 4 }}>
              <ThemedText type="smallBold" style={{ color: theme.infoText }}>
                Approximate Daily Targets
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Energy: ~{stage.dailyTarget.caloriesKcal} kcal · Protein: {stage.dailyTarget.proteinG}g · Iron: {stage.dailyTarget.ironMg}mg · Calcium: {stage.dailyTarget.calciumMg}mg
              </ThemedText>
            </Card>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Filter Bottom Sheet */}
      <Modal
        visible={showFilterSheet}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowFilterSheet(false)}>
        <SafeAreaView style={[styles.sheetSafe, { backgroundColor: theme.background }]}>
          <View style={[styles.sheetHeader, { borderBottomColor: theme.border }]}>
            <ThemedText type="subtitle" style={{ flex: 1 }}>
              Filter Dishes
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close dish filters"
              hitSlop={8}
              onPress={() => setShowFilterSheet(false)}
              style={[styles.closeBtn, { backgroundColor: theme.backgroundElement }]}>
              <AppIcon name="close" size={20} color={theme.text} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.sheetBody}>
            <ThemedText type="smallBold">Region</ThemedText>
            <View style={styles.chipRow}>
              <Chip label={t.regionBoth} selected={regionFilter === 'both'} onPress={() => setRegionFilter('both')} />
              <Chip label={t.regionSouth} selected={regionFilter === 'south_india'} onPress={() => setRegionFilter('south_india')} tone="veg" />
              <Chip label={t.regionNorth} selected={regionFilter === 'north_india'} onPress={() => setRegionFilter('north_india')} tone="egg" />
            </View>

            <ThemedText type="smallBold">Diet</ThemedText>
            <View style={styles.chipRow}>
              <Chip label={t.dietAll} selected={dietFilter === 'all'} onPress={() => setDietFilter('all')} />
              <Chip label="Veg" selected={dietFilter === 'veg'} onPress={() => setDietFilter('veg')} tone="veg" />
              <Chip label="Egg" selected={dietFilter === 'eggetarian'} onPress={() => setDietFilter('eggetarian')} tone="egg" />
              <Chip label="Veg + Non-Veg" selected={dietFilter === 'non_veg'} onPress={() => setDietFilter('non_veg')} tone="nonVeg" />
            </View>

            <ThemedText type="smallBold">Meal Slot</ThemedText>
            <View style={styles.chipRow}>
              <Chip label="Any slot" selected={slotFilter === 'all'} onPress={() => setSlotFilter('all')} />
              {(Object.keys(MEAL_SLOT_LABELS) as MealSlot[]).map((slot) => (
                <Chip
                  key={slot}
                  label={MEAL_SLOT_LABELS[slot]}
                  selected={slotFilter === slot}
                  onPress={() => setSlotFilter(slot)}
                  tone="info"
                />
              ))}
            </View>

            <ThemedText type="smallBold">Tried Status</ThemedText>
            <View style={styles.chipRow}>
              <Chip label="Any" selected={triedFilter === 'all'} onPress={() => setTriedFilter('all')} />
              <Chip label="New to try" selected={triedFilter === 'new'} onPress={() => setTriedFilter('new')} tone="veg" />
              <Chip label="Tried" selected={triedFilter === 'tried'} onPress={() => setTriedFilter('tried')} tone="lavender" />
              <Chip label="Watch reaction" selected={triedFilter === 'watch'} onPress={() => setTriedFilter('watch')} tone="nonVeg" />
            </View>
          </ScrollView>
          <View style={[styles.sheetFooter, { borderTopColor: theme.border, backgroundColor: theme.surface }]}>
            <Button title="Reset all" variant="ghost" size="sm" onPress={resetAllFilters} />
            <Button
              title={`Show ${filteredFoods.length} dishes`}
              onPress={() => setShowFilterSheet(false)}
              style={{ flex: 1 }}
            />
          </View>
        </SafeAreaView>
      </Modal>

      <PantrySheet
        visible={showPantry}
        onClose={() => setShowPantry(false)}
        profile={profile}
        onSubmitItems={handlePantryItems}
      />

      <ToastBanner
        message={toast?.message ?? null}
        tone={toast?.tone ?? 'success'}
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

function MiniTargetBar({
  label,
  logged,
  planned,
  target,
  unit,
  showLogged = true,
  color,
}: {
  label: string;
  logged: number;
  planned: number;
  target: number;
  unit: string;
  showLogged?: boolean;
  color: string;
}) {
  const theme = useTheme();
  const safeTarget = Math.max(0.1, target);
  const plannedPct = Math.min(100, Math.round((planned / safeTarget) * 100));
  const loggedPct = showLogged ? Math.min(100, Math.round((logged / safeTarget) * 100)) : 0;
  const formattedPlanned = planned.toFixed(unit === 'kcal' ? 0 : 1);
  const formattedLogged = logged.toFixed(unit === 'kcal' ? 0 : 1);
  return (
    <View style={styles.miniBarBox}>
      <View style={[styles.rowBetween, { flexWrap: 'wrap' }]}>
        <ThemedText type="caption" themeColor="textSecondary">
          {label}
        </ThemedText>
        <ThemedText type="caption" style={{ fontVariant: ['tabular-nums'], fontSize: 11 }}>
          {showLogged ? `${formattedLogged}/${formattedPlanned} ${unit}` : `${formattedPlanned} ${unit}`}
        </ThemedText>
      </View>
      <View style={[styles.track, { backgroundColor: theme.backgroundElement }]}>
        <View
          style={[
            styles.trackFillAbs,
            { width: `${plannedPct}%`, backgroundColor: `${color}38` },
          ]}
        />
        {showLogged ? (
          <View
            style={[
              styles.trackFillAbs,
              { width: `${loggedPct}%`, backgroundColor: color },
            ]}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { padding: Spacing.four, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  pantryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.three,
    minHeight: 40,
    borderRadius: Radius.full,
  },
  headerInfoBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hScroll: { gap: Spacing.two, paddingVertical: 2 },
  stagePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.three,
    paddingVertical: 9,
    borderRadius: Radius.full,
  },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  filterBtn: {
    minWidth: 46,
    height: 46,
    borderRadius: Radius.input,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
  },
  filterCountBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  dishGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  dishTile: {
    position: 'relative',
    flexBasis: '47%',
    flexGrow: 1,
    maxWidth: '49%',
    borderRadius: Radius.tile,
    borderCurve: 'continuous',
    borderWidth: 1,
    overflow: 'hidden',
  },
  dishImageWrap: {
    position: 'relative',
    width: '100%',
    aspectRatio: 4 / 3,
  },
  dishImage: { width: '100%', height: '100%' },
  cornerTopLeft: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dietDotWrap: {
    width: 20,
    height: 20,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dietDot: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
  },
  catBadge: {
    width: 20,
    height: 20,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickPlusBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texturePillWrap: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  texturePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    maxWidth: '82%',
  },
  texturePillText: {
    color: '#FFFFFF',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
  },
  triedDot: {
    width: 18,
    height: 18,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dishMeta: {
    padding: Spacing.three,
    gap: 3,
  },
  planTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  dayBubbles: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayBubble: {
    flex: 1,
    height: 40,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shuffleBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBarsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two + 2,
  },
  miniBarBox: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 120,
    gap: 4,
  },
  track: {
    height: 7,
    borderRadius: Radius.full,
    overflow: 'hidden',
    position: 'relative',
  },
  trackFillAbs: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: Radius.full,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  planCard: { gap: Spacing.two },
  planBodyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  planThumb: {
    width: 52,
    height: 52,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  swapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 8,
    borderRadius: Radius.full,
    minHeight: 38,
  },
  markBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.three,
    paddingVertical: 8,
    borderRadius: Radius.full,
    minHeight: 38,
  },
  savedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  savedThumb: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    borderCurve: 'continuous',
  },
  disclaimer: { textAlign: 'center', paddingTop: Spacing.two },
  sheetSafe: { flex: 1 },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  sheetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderTopWidth: 1,
  },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
});
