import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ClearableInput } from '@/components/ui/clearable-input';
import { EmptyState } from '@/components/ui/empty-state';
import { KeyboardScreen } from '@/components/ui/keyboard-screen';
import { ToastBanner } from '@/components/ui/toast-banner';
import { BottomTabInset, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { INDIAN_FOODS, MEAL_SLOT_LABELS, TEXTURE_LABELS } from '@/data/foods';
import { getMealImageSource } from '@/data/meal-images';
import { getFoodsForStage, buildWeeklyMealPlan, getFoodById, isFoodAllowedForDiet, isFoodAllowedForRegion } from '@/data/meal-plans';
import { useTheme } from '@/hooks/use-theme';
import { useApp, useT } from '@/store/app-context';
import type { AgeStageId, DietPreference, MealSlot, RegionPreference } from '@/types/models';
import {
  AGE_STAGES,
  getBabyAgeBreakdown,
  getStageById,
  getStageForAgeMonths,
  toLocalDateKey,
} from '@/utils/baby-age';

export function MealsScreenBody() {
  const theme = useTheme();
  const router = useRouter();
  const t = useT();
  const { profile, triedFoods, mealLogs, logMeal, removeMealLog } = useApp();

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
  const [viewMode, setViewMode] = useState<'foods' | 'weekly'>('foods');
  const [slotFilter, setSlotFilter] = useState<'all' | MealSlot>('all');
  const [query, setQuery] = useState('');
  const [dayIdx, setDayIdx] = useState(0);
  const [swapSeed, setSwapSeed] = useState(0);
  const [slotOffsets, setSlotOffsets] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<string | null>(null);

  const stage = getStageById(selectedStageId);
  const effectiveDiet: DietPreference = dietFilter === 'all' ? 'non_veg' : dietFilter;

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
    const t = { kcal: 0, protein: 0, iron: 0, calcium: 0, b12: 0 };
    todayMealLogs.forEach((m) => {
      const f = getFoodById(m.foodId);
      if (!f) return;
      t.kcal += f.nutrition.caloriesKcal;
      t.protein += f.nutrition.proteinG;
      t.iron += f.nutrition.ironMg;
      t.calcium += f.nutrition.calciumMg;
      t.b12 += f.nutrition.vitaminB12Mcg;
    });
    return t;
  }, [todayMealLogs]);

  const loggedToday = useMemo(() => {
    const map = new Set<string>();
    todayMealLogs.forEach((m) => map.add(`${m.slot}_${m.foodId}`));
    return map;
  }, [todayMealLogs]);

  const activeDay = weeklyPlan[dayIdx] ?? weeklyPlan[0];
  const getFoodForSlot = (slot: MealSlot) => {
    const baseId = activeDay.slots[slot];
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

  const flashToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardScreen>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[styles.scrollContent, { paddingBottom: BottomTabInset + 32 }]}>
        <View style={styles.inner}>
          <View>
            <ThemedText type="title">{t.mealsTitle}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t.mealsSubtitle}
            </ThemedText>
          </View>

          {/* Age Stage Selector */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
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

          {/* Stage Overview Card */}
          <Card tone={selectedStageId === '0-6m' ? 'primarySoft' : 'vegSoft'} style={styles.stageCard}>
            <View style={styles.rowBetween}>
              <Badge label={stage.label} tone={selectedStageId === '0-6m' ? 'primary' : 'veg'} />
              <ThemedText type="caption" themeColor="textSecondary">
                {stage.mealsPerDay}
              </ThemedText>
            </View>
            <ThemedText type="section">{stage.title}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {stage.summary}
            </ThemedText>
            <View style={styles.bulletGroup}>
              {stage.safetyRules.map((rule) => (
                <View key={rule} style={styles.bulletRow}>
                  <AppIcon name="shield" size={14} color={selectedStageId === '0-6m' ? theme.primary : theme.veg} />
                  <ThemedText type="caption" style={{ flex: 1 }}>
                    {rule}
                  </ThemedText>
                </View>
              ))}
            </View>
            <ThemedText type="caption" themeColor="textMuted">
              Daily estimate: ~{stage.dailyTarget.caloriesKcal} kcal · {stage.dailyTarget.proteinG}g protein · {stage.dailyTarget.ironMg}mg iron · {stage.dailyTarget.calciumMg}mg calcium
            </ThemedText>
          </Card>

          {/* View Mode Switch */}
          <View style={[styles.segmentBar, { backgroundColor: theme.backgroundElement }]}>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: viewMode === 'foods' }}
              onPress={() => setViewMode('foods')}
              style={[styles.segmentBtn, viewMode === 'foods' ? { backgroundColor: theme.surface } : null]}>
              <AppIcon name="meals" size={16} color={viewMode === 'foods' ? theme.veg : theme.textMuted} />
              <ThemedText type="smallBold" style={{ color: viewMode === 'foods' ? theme.text : theme.textMuted }}>
                {t.foodsAndNutrients}
              </ThemedText>
            </Pressable>
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: viewMode === 'weekly' }}
              onPress={() => setViewMode('weekly')}
              style={[styles.segmentBtn, viewMode === 'weekly' ? { backgroundColor: theme.surface } : null]}>
              <AppIcon name="calendar" size={16} color={viewMode === 'weekly' ? theme.primary : theme.textMuted} />
              <ThemedText type="smallBold" style={{ color: viewMode === 'weekly' ? theme.text : theme.textMuted }}>
                {t.weeklyPlanner}
              </ThemedText>
            </Pressable>
          </View>

          {/* Cook With Kitchen Items Shortcut */}
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/chat')}>
            <Card tone="eggSoft" style={styles.kitchenBanner}>
              <View style={[styles.kitchenIcon, { backgroundColor: theme.surface }]}>
                <AppIcon name="sparkles" size={19} color={theme.egg} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="smallBold">Cook with ingredients you have at home</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  Pick vegetables, grains, egg, or non-veg in Care Assistant for an age-safe recipe.
                </ThemedText>
              </View>
              <AppIcon name="chevronRight" size={18} color={theme.egg} />
            </Card>
          </Pressable>

          {/* Regional Food Style Customization */}
          <View style={styles.chipRow}>
            <Chip
              label={t.regionSouth}
              selected={regionFilter === 'south_india'}
              onPress={() => setRegionFilter('south_india')}
              tone="veg"
            />
            <Chip
              label={t.regionNorth}
              selected={regionFilter === 'north_india'}
              onPress={() => setRegionFilter('north_india')}
              tone="egg"
            />
            <Chip
              label={t.regionBoth}
              selected={regionFilter === 'both'}
              onPress={() => setRegionFilter('both')}
            />
          </View>

          {/* Diet Filter Chips */}
          <View style={styles.chipRow}>
            <Chip label={t.dietAll} selected={dietFilter === 'all'} onPress={() => setDietFilter('all')} />
            <Chip label={t.dietVeg} selected={dietFilter === 'veg'} onPress={() => setDietFilter('veg')} tone="veg" />
            <Chip label={t.dietEgg} selected={dietFilter === 'eggetarian'} onPress={() => setDietFilter('eggetarian')} tone="egg" />
            <Chip label={t.dietCombined} selected={dietFilter === 'non_veg'} onPress={() => setDietFilter('non_veg')} tone="nonVeg" />
          </View>

          {todayMealLogs.length > 0 ? (
            <Card tone="infoSoft" style={styles.stageCard}>
              <ThemedText type="smallBold" style={{ color: theme.info }}>
                Today’s Logged Solids ({todayMealLogs.length})
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                ~{todayLoggedNutrients.kcal} kcal · {todayLoggedNutrients.protein.toFixed(1)}g protein · Iron {todayLoggedNutrients.iron.toFixed(1)}mg · Calcium {Math.round(todayLoggedNutrients.calcium)}mg · B12 {todayLoggedNutrients.b12.toFixed(1)}mcg
              </ThemedText>
              <View style={{ gap: 4 }}>
                {todayMealLogs.slice(0, 4).map((m) => {
                  const f = getFoodById(m.foodId);
                  return (
                    <View key={m.id} style={styles.rowBetween}>
                      <ThemedText type="caption" style={{ flex: 1 }}>
                        {MEAL_SLOT_LABELS[m.slot]}: {f?.name ?? m.foodId}
                      </ThemedText>
                      <Pressable onPress={() => removeMealLog(m.id)}>
                        <ThemedText type="caption" style={{ color: theme.danger }}>
                          Undo
                        </ThemedText>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </Card>
          ) : null}

          {viewMode === 'foods' ? (
            <View style={styles.list}>
              <ClearableInput
                value={query}
                onChangeText={setQuery}
                surfaceTone="surface"
                leadingIcon="search"
                placeholder="Search millet, rice, egg, fish, paneer, B12..."
              />

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                <Chip label="Any status" selected={triedFilter === 'all'} onPress={() => setTriedFilter('all')} />
                <Chip label="New to try" selected={triedFilter === 'new'} onPress={() => setTriedFilter('new')} tone="veg" />
                <Chip label="Tried" selected={triedFilter === 'tried'} onPress={() => setTriedFilter('tried')} />
                <Chip label="Watch reaction" selected={triedFilter === 'watch'} onPress={() => setTriedFilter('watch')} tone="nonVeg" />
              </ScrollView>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                <Chip label="Any slot" selected={slotFilter === 'all'} onPress={() => setSlotFilter('all')} />
                {(Object.keys(MEAL_SLOT_LABELS) as MealSlot[]).map((slot) => (
                  <Chip
                    key={slot}
                    label={MEAL_SLOT_LABELS[slot]}
                    selected={slotFilter === slot}
                    onPress={() => setSlotFilter(slot)}
                  />
                ))}
              </ScrollView>

              {filteredFoods.length === 0 ? (
                <EmptyState
                  icon="meals"
                  title="No dishes match these filters"
                  description="Try switching the meal slot to Any slot or changing the diet filter."
                  actionTitle="Reset filters"
                  onAction={() => {
                    setSlotFilter('all');
                    setQuery('');
                    setDietFilter('all');
                  }}
                />
              ) : (
                filteredFoods.map((food) => {
                  const tried = triedFoods[food.id];
                  const dietTone =
                    food.dietType === 'veg' ? 'veg' : food.dietType === 'eggetarian' ? 'egg' : 'nonVeg';
                  const dietLabel =
                    food.dietType === 'veg' ? t.dietVeg.toUpperCase() : food.dietType === 'eggetarian' ? t.dietEgg.toUpperCase() : 'NON-VEG';

                  return (
                    <Pressable
                      key={food.id}
                      accessibilityRole="button"
                      onPress={() => router.push(`/meal/${food.id}`)}>
                      <Card style={styles.foodCard}>
                        <View style={styles.foodTopRow}>
                          <Image
                            source={getMealImageSource(food)}
                            contentFit="cover"
                            transition={220}
                            style={[styles.foodThumb, { backgroundColor: theme.backgroundElement }]}
                          />
                          <View style={{ flex: 1, gap: 4 }}>
                            <View style={styles.badgeGroup}>
                              <Badge label={dietLabel} tone={dietTone} />
                              <Badge label={food.regionTag} tone="neutral" />
                              {tried ? (
                                <Badge
                                  label={tried.reaction === 'none' ? `Tried` : 'Watch'}
                                  tone={tried.reaction === 'none' ? 'info' : 'danger'}
                                />
                              ) : null}
                            </View>
                            <ThemedText type="headline" numberOfLines={2}>
                              {food.name}
                            </ThemedText>
                            <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
                              {food.localNames} · {TEXTURE_LABELS[food.texture]}
                            </ThemedText>
                          </View>
                          <AppIcon name="chevronRight" size={18} color={theme.textMuted} />
                        </View>

                        <View style={[styles.macroStrip, { backgroundColor: theme.backgroundElement }]}>
                          <MacroMini label="kcal" value={`${food.nutrition.caloriesKcal}`} />
                          <MacroMini label="Protein" value={`${food.nutrition.proteinG}g`} />
                          <MacroMini label="Iron" value={`${food.nutrition.ironMg}mg`} />
                          <MacroMini label="Calcium" value={`${food.nutrition.calciumMg}mg`} />
                          <MacroMini label="B12" value={`${food.nutrition.vitaminB12Mcg}mcg`} />
                        </View>

                        <ThemedText type="caption" themeColor="textMuted">
                          {food.servingSize} · {food.highlightTag}
                        </ThemedText>
                      </Card>
                    </Pressable>
                  );
                })
              )}
            </View>
          ) : (
            <View style={styles.list}>
              <View style={styles.rowBetween}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                  {weeklyPlan.map((d) => (
                    <Chip
                      key={d.dayIndex}
                      label={d.dayLabel}
                      selected={dayIdx === d.dayIndex}
                      onPress={() => setDayIdx(d.dayIndex)}
                    />
                  ))}
                </ScrollView>
              </View>

              <Card style={styles.stageCard}>
                <View style={styles.rowBetween}>
                  <ThemedText type="headline">{activeDay.dayLabel} Nutrition Sum</ThemedText>
                  <Button
                    title="Shuffle Plan"
                    variant="secondary"
                    size="sm"
                    icon="swap"
                    onPress={() => setSwapSeed((s) => s + 1)}
                  />
                </View>
                <View style={styles.progressGrid}>
                  <TargetBar label="Energy" value={dayTotals.calories} target={stage.dailyTarget.caloriesKcal} unit="kcal" color={theme.primary} />
                  <TargetBar label="Protein" value={dayTotals.protein} target={stage.dailyTarget.proteinG} unit="g" color={theme.veg} />
                  <TargetBar label="Iron" value={dayTotals.iron} target={stage.dailyTarget.ironMg} unit="mg" color={theme.nonVeg} />
                  <TargetBar label="Calcium" value={dayTotals.calcium} target={stage.dailyTarget.calciumMg} unit="mg" color={theme.info} />
                </View>
                <ThemedText type="caption" themeColor="textMuted">
                  Solid foods add on top of milk feeds. Est. Vitamin B12 from planned dishes: {dayTotals.b12.toFixed(1)} mcg.
                </ThemedText>
              </Card>

              {(['morning', 'mid_morning', 'lunch', 'evening', 'dinner'] as MealSlot[]).map((slot) => {
                const food = getFoodForSlot(slot);
                if (!food) return null;
                const done = loggedToday.has(`${slot}_${food.id}`);
                const offsetKey = `${dayIdx}_${slot}`;
                return (
                  <Card key={slot} style={styles.planCard}>
                    <View style={styles.rowBetween}>
                      <Badge label={MEAL_SLOT_LABELS[slot]} tone="neutral" />
                      <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Swap ${MEAL_SLOT_LABELS[slot]} meal`}
                          onPress={() =>
                            setSlotOffsets((prev) => ({ ...prev, [offsetKey]: (prev[offsetKey] ?? 0) + 1 }))
                          }
                          style={[styles.swapBtn, { backgroundColor: theme.backgroundElement }]}>
                          <AppIcon name="swap" size={14} color={theme.textSecondary} />
                          <ThemedText type="caption" themeColor="textSecondary">
                            Swap
                          </ThemedText>
                        </Pressable>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            logMeal(food.id, slot);
                            flashToast(`Logged ${food.name} for ${MEAL_SLOT_LABELS[slot]}!`);
                          }}
                          style={[
                            styles.markBtn,
                            { backgroundColor: done ? theme.vegSoft : theme.primarySoft },
                          ]}>
                          <AppIcon name={done ? 'checkCircle' : 'plus'} size={15} color={done ? theme.veg : theme.primary} />
                          <ThemedText type="caption" style={{ color: done ? theme.veg : theme.primary, fontWeight: '700' }}>
                            {done ? 'Fed Today' : 'Mark Fed'}
                          </ThemedText>
                        </Pressable>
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
                          {food.nutrition.caloriesKcal} kcal · {food.nutrition.proteinG}g protein · Iron {food.nutrition.ironMg}mg
                        </ThemedText>
                      </View>
                      <AppIcon name="chevronRight" size={17} color={theme.textMuted} />
                    </Pressable>
                  </Card>
                );
              })}
            </View>
          )}

          <ThemedText type="caption" themeColor="textMuted" style={styles.disclaimer}>
            Nutrition values are approximate per baby serving based on ICMR-NIN Indian Food Composition estimates. Always introduce allergenic foods carefully and discuss personalized nutrition with your pediatrician.
          </ThemedText>
        </View>
      </ScrollView>
      </KeyboardScreen>
      <ToastBanner message={toast} onDismiss={() => setToast(null)} />
    </SafeAreaView>
  );
}

function MacroMini({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.macroCol}>
      <ThemedText type="smallBold" style={{ fontVariant: ['tabular-nums'] }}>
        {value}
      </ThemedText>
      <ThemedText type="caption" themeColor="textMuted">
        {label}
      </ThemedText>
    </View>
  );
}

function TargetBar({
  label,
  value,
  target,
  unit,
  color,
}: {
  label: string;
  value: number;
  target: number;
  unit: string;
  color: string;
}) {
  const theme = useTheme();
  const pct = Math.min(100, Math.round((value / Math.max(0.1, target)) * 100));
  return (
    <View style={{ gap: 4 }}>
      <View style={styles.rowBetween}>
        <ThemedText type="caption" themeColor="textSecondary">
          {label}
        </ThemedText>
        <ThemedText type="caption" style={{ fontVariant: ['tabular-nums'] }}>
          {value.toFixed(unit === 'kcal' ? 0 : 1)} / {target} {unit} ({pct}%)
        </ThemedText>
      </View>
      <View style={[styles.track, { backgroundColor: theme.backgroundElement }]}>
        <View style={{ width: `${pct}%`, height: '100%', backgroundColor: color, borderRadius: Radius.full }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: { padding: Spacing.four, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.four },
  hScroll: { gap: Spacing.two, paddingVertical: 2 },
  stageCard: { gap: Spacing.two },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two, flexWrap: 'wrap' },
  bulletGroup: { gap: 6, marginTop: 2 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  segmentBar: { flexDirection: 'row', padding: 4, borderRadius: Radius.md, gap: 4 },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.two + 2,
    borderRadius: Radius.sm,
    minHeight: 42,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  toast: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  list: { gap: Spacing.three },
  kitchenBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  kitchenIcon: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  foodCard: { gap: Spacing.two + 2 },
  foodTopRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  foodThumb: {
    width: 72,
    height: 72,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  badgeGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  planBodyRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  planThumb: {
    width: 52,
    height: 52,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
  },
  macroStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.md,
  },
  macroCol: { alignItems: 'center' },
  progressGrid: { gap: Spacing.two },
  track: { height: 8, borderRadius: Radius.full, overflow: 'hidden' },
  planCard: { gap: Spacing.two },
  swapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  markBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.three,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  disclaimer: { textAlign: 'center', paddingTop: Spacing.two },
});
