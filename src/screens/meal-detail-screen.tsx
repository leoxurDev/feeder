import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { use, useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { ALLERGEN_LABELS, MEAL_SLOT_LABELS, TEXTURE_LABELS } from '@/data/foods';
import { getMealImageSource, getMealPrepImageCaption } from '@/data/meal-images';
import { getFoodById } from '@/data/meal-plans';
import { useTheme } from '@/hooks/use-theme';
import { useApp } from '@/store/app-context';
import type { FoodPreference, FoodReaction } from '@/types/models';

export function MealDetailScreenBody({ foodId }: { foodId: string }) {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const headerHeight = use(HeaderHeightContext) ?? 80;
  const { triedFoods, updateTriedFood, logMeal, removeMealLog, queueChatPrompt } = useApp();
  const food = getFoodById(foodId);

  const existing = food ? triedFoods[food.id] : undefined;
  const [preference, setPreference] = useState<FoodPreference>(existing?.preference ?? 'loved');
  const [reaction, setReaction] = useState<FoodReaction>(existing?.reaction ?? 'none');
  const [daysTried, setDaysTried] = useState<number>(existing?.daysTried ?? 1);
  const [notes, setNotes] = useState<string>(existing?.notes ?? '');
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [cookTimerSecs, setCookTimerSecs] = useState<number>(0);
  const [cookRunning, setCookRunning] = useState<boolean>(false);
  const cookEndAtRef = useRef<number | null>(null);
  const [safetyExpanded, setSafetyExpanded] = useState<boolean>(!!food?.avoidUnder12m);
  const [nutritionExpanded, setNutritionExpanded] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const flash = (message: string, undo?: () => void) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, undo });
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (!cookRunning) {
      cookEndAtRef.current = null;
      return;
    }
    if (cookEndAtRef.current === null) {
      cookEndAtRef.current = Date.now() + cookTimerSecs * 1000;
    }

    const syncTimer = () => {
      const endAt = cookEndAtRef.current;
      if (endAt === null) return;
      const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setCookTimerSecs(remaining);
      if (remaining <= 0) {
        cookEndAtRef.current = null;
        setCookRunning(false);
        if (Platform.OS !== 'web') {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        }
        flash('Cooking timer finished! Check texture & cool slightly before serving.');
      }
    };

    const id = setInterval(syncTimer, 500);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') syncTimer();
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cookRunning]);

  if (!food) {
    return (
      <View style={[styles.missing, { backgroundColor: theme.background }]}>
        <Stack.Screen options={{ title: 'Dish Details' }} />
        <EmptyState
          icon="meals"
          title="Recipe not found"
          description="Return to the Meals tab to explore all 0–4 year Indian dishes."
        />
      </View>
    );
  }

  const dietTone =
    food.dietType === 'veg' ? 'veg' : food.dietType === 'eggetarian' ? 'egg' : 'nonVeg';
  const dietLabel =
    food.dietType === 'veg' ? 'Veg' : food.dietType === 'eggetarian' ? 'Egg' : 'Non-Veg';

  const n = food.nutrition;
  const macroRows = [
    { label: 'Energy (Calories)', value: `${n.caloriesKcal} kcal` },
    { label: 'Protein', value: `${n.proteinG} g` },
    { label: 'Carbohydrates', value: `${n.carbsG} g` },
    { label: 'Healthy Fats', value: `${n.fatG} g` },
    { label: 'Dietary Fiber', value: `${n.fiberG} g` },
  ];
  const microRows = [
    { label: 'Iron', value: `${n.ironMg} mg` },
    { label: 'Calcium', value: `${n.calciumMg} mg` },
    { label: 'Zinc', value: `${n.zincMg} mg` },
    { label: 'Potassium', value: `${n.potassiumMg} mg` },
    { label: 'Vitamin A', value: `${n.vitaminAMcg} mcg` },
    { label: 'Vitamin C', value: `${n.vitaminCMg} mg` },
    { label: 'Vitamin D', value: `${n.vitaminDMcg} mcg` },
    { label: 'Vitamin B12', value: `${n.vitaminB12Mcg} mcg` },
    { label: 'Folate (B9)', value: `${n.folateMcg} mcg` },
  ];

  const handleSaveTrial = () => {
    updateTriedFood({
      foodId: food.id,
      firstTriedAt: existing?.firstTriedAt ?? new Date().toISOString(),
      daysTried,
      reaction,
      preference,
      notes: notes.trim() || undefined,
    });
    flash('Saved to 3-day new-food tracker!');
  };

  const handleAskAboutDish = () => {
    queueChatPrompt(
      `Tell me briefly how to customize "${food.name}" (${dietLabel}, ${food.minAgeMonths}–${food.maxAgeMonths}m) for my baby's age, safe texture, and one nutrient-boosting add-in.`
    );
    router.push('/chat');
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <KeyboardScreen offset={headerHeight}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          style={{ backgroundColor: theme.background }}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 36 }]}>
          <Stack.Screen options={{ title: food.isMomRecoveryFood ? 'Mom Diet' : 'Recipe & Nutrition' }} />
          <View style={styles.inner}>
            {/* Full-Bleed Rounded Hero Photo with Floating Diet & Age Pills */}
            <Animated.View entering={FadeInDown.duration(260)} style={styles.heroWrap}>
              <View style={styles.heroImageBox}>
                <Image
                  source={getMealImageSource(food)}
                  contentFit="cover"
                  transition={250}
                  style={[styles.heroImage, { backgroundColor: theme.backgroundElement }]}
                />
                <View style={styles.heroTopPills}>
                  <Badge label={dietLabel} tone={dietTone} />
                  <Badge label={`${food.minAgeMonths}–${food.maxAgeMonths}m`} tone="neutral" />
                  <Badge label={TEXTURE_LABELS[food.texture]} tone="info" />
                </View>
              </View>
              <ThemedText type="caption" themeColor="textMuted" style={styles.heroCaption}>
                {getMealPrepImageCaption(food)}
              </ThemedText>
            </Animated.View>

            {/* Title + Primary Actions */}
            <View style={{ gap: 6 }}>
              <ThemedText type="title">{food.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {food.localNames} · {food.servingSize} · {food.regionTag}
              </ThemedText>
              <ThemedText type="caption" themeColor="textMuted">
                Best for: {food.mealSlots.map((s) => MEAL_SLOT_LABELS[s]).join(', ')}
              </ThemedText>
            </View>

            <View style={styles.actionRow}>
              {!food.isMomRecoveryFood ? (
                <Button
                  title="Log as Fed Today"
                  icon="checkCircle"
                  onPress={() => {
                    const logged = logMeal(food.id, food.mealSlots[0] ?? 'lunch');
                    flash(`Logged ${food.name}!`, () => removeMealLog(logged.id));
                  }}
                  style={{ flex: 1 }}
                />
              ) : null}
              <Button
                title="Ask AI"
                variant="secondary"
                icon="sparkles"
                onPress={handleAskAboutDish}
                style={food.isMomRecoveryFood ? { flex: 1 } : undefined}
              />
            </View>

            {/* Slim Collapsible Safety Strip (expanded automatically if avoidUnder12m applies) */}
            <Card tone={food.avoidUnder12m ? 'dangerSoft' : 'eggSoft'} style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: safetyExpanded }}
                onPress={() => setSafetyExpanded((v) => !v)}
                style={styles.collapseHeader}>
                <AppIcon
                  name={food.avoidUnder12m ? 'warning' : 'shield'}
                  size={18}
                  color={food.avoidUnder12m ? theme.dangerText : theme.eggText}
                />
                <ThemedText
                  type="smallBold"
                  style={{
                    flex: 1,
                    color: food.avoidUnder12m ? theme.dangerText : theme.eggText,
                  }}>
                  {food.avoidUnder12m
                    ? 'Under 12m safety note'
                    : food.allergens.length > 0
                      ? `Allergens: ${food.allergens.map((a) => ALLERGEN_LABELS[a] ?? a).join(', ')}`
                      : 'Safe texture & no top allergens'}
                </ThemedText>
                <AppIcon
                  name={safetyExpanded ? 'chevronUp' : 'chevronDown'}
                  size={16}
                  color={food.avoidUnder12m ? theme.dangerText : theme.eggText}
                />
              </Pressable>
              {safetyExpanded ? (
                <View style={{ gap: Spacing.two, marginTop: 4 }}>
                  <ThemedText type="small">{food.chokingSafetyNote}</ThemedText>
                  {food.avoidUnder12m ? (
                    <ThemedText type="smallBold" style={{ color: theme.dangerText }}>
                      Under 12m reminder: {food.avoidUnder12m}
                    </ThemedText>
                  ) : null}
                  <View style={styles.badges}>
                    {food.allergens.length === 0 ? (
                      <Badge label="No top common allergens" tone="veg" />
                    ) : (
                      food.allergens.map((a) => (
                        <Badge key={a} label={ALLERGEN_LABELS[a] ?? a} tone="danger" />
                      ))
                    )}
                  </View>
                </View>
              ) : null}
            </Card>

            {/* Ingredients, Interactive Cooking Steps & Timer */}
            <Card style={styles.card}>
              <ThemedText type="section">Ingredients</ThemedText>
              {food.ingredients.map((ing) => (
                <View key={ing} style={styles.stepRow}>
                  <AppIcon name="check" size={16} color={theme.vegText} />
                  <ThemedText type="default" style={{ flex: 1 }}>
                    {ing}
                  </ThemedText>
                </View>
              ))}

              <View style={[styles.prepHeader, { marginTop: Spacing.two }]}>
                <View style={{ flex: 1 }}>
                  <ThemedText type="section">Cooking Steps</ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    Tap each step to check off as you cook
                  </ThemedText>
                </View>
                {Object.values(checkedSteps).some(Boolean) ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Reset checked cooking steps"
                    hitSlop={8}
                    onPress={() => setCheckedSteps({})}>
                    <ThemedText type="caption" style={{ color: theme.primaryText, fontWeight: '700' }}>
                      Reset
                    </ThemedText>
                  </Pressable>
                ) : null}
              </View>

              {(() => {
                const doneCount = food.prepSteps.filter((_, i) => checkedSteps[i]).length;
                const pct = Math.round((doneCount / Math.max(1, food.prepSteps.length)) * 100);
                return (
                  <View style={{ gap: 4 }}>
                    <View style={styles.prepHeader}>
                      <ThemedText type="caption" themeColor="textMuted">
                        Progress: {doneCount} / {food.prepSteps.length} steps
                      </ThemedText>
                      <ThemedText
                        type="caption"
                        style={{
                          color: pct === 100 ? theme.vegText : theme.primaryText,
                          fontWeight: '700',
                        }}>
                        {pct === 100 ? 'Ready to cool & serve!' : `${pct}%`}
                      </ThemedText>
                    </View>
                    <View style={[styles.progressTrack, { backgroundColor: theme.backgroundElement }]}>
                      <View
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          backgroundColor: pct === 100 ? theme.veg : theme.primary,
                          borderRadius: Radius.full,
                        }}
                      />
                    </View>
                  </View>
                );
              })()}

              {food.prepSteps.map((st, idx) => {
                const done = !!checkedSteps[idx];
                return (
                  <Pressable
                    key={st}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: done }}
                    onPress={() => setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                    style={[
                      styles.checkStepRow,
                      {
                        backgroundColor: done ? theme.vegSoft : theme.backgroundElement,
                        borderColor: done ? theme.veg : theme.border,
                      },
                    ]}>
                    <View
                      style={[
                        styles.stepBadge,
                        { backgroundColor: done ? theme.veg : theme.primary },
                      ]}>
                      {done ? (
                        <AppIcon name="check" size={13} color={theme.onTint} />
                      ) : (
                        <ThemedText type="caption" style={{ color: theme.onTint, fontWeight: '700' }}>
                          {idx + 1}
                        </ThemedText>
                      )}
                    </View>
                    <ThemedText
                      type="default"
                      style={{
                        flex: 1,
                        textDecorationLine: done ? 'line-through' : 'none',
                        opacity: done ? 0.65 : 1,
                      }}>
                      {st}
                    </ThemedText>
                  </Pressable>
                );
              })}

              {/* Cooking Timer */}
              <View
                style={[
                  styles.timerBox,
                  { backgroundColor: theme.backgroundElement, borderColor: theme.border },
                ]}>
                <View style={styles.prepHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <AppIcon name="clock" size={16} color={theme.primaryText} />
                    <ThemedText type="smallBold">Cooking Timer</ThemedText>
                  </View>
                  <ThemedText
                    type="headline"
                    style={{
                      fontVariant: ['tabular-nums'],
                      color: cookRunning ? theme.primaryText : theme.text,
                    }}>
                    {`${Math.floor(cookTimerSecs / 60)}:${String(cookTimerSecs % 60).padStart(2, '0')}`}
                  </ThemedText>
                </View>
                <View style={styles.badges}>
                  {[5, 10, 15].map((m) => (
                    <Chip
                      key={m}
                      label={`${m} min`}
                      selected={false}
                      onPress={() => {
                        cookEndAtRef.current = Date.now() + m * 60 * 1000;
                        setCookTimerSecs(m * 60);
                        setCookRunning(true);
                      }}
                    />
                  ))}
                  {cookTimerSecs > 0 ? (
                    <Chip
                      label={cookRunning ? 'Pause' : 'Resume'}
                      selected={cookRunning}
                      tone="veg"
                      onPress={() => {
                        if (cookRunning) {
                          cookEndAtRef.current = null;
                          setCookRunning(false);
                        } else {
                          cookEndAtRef.current = Date.now() + cookTimerSecs * 1000;
                          setCookRunning(true);
                        }
                      }}
                    />
                  ) : null}
                  {cookTimerSecs > 0 ? (
                    <Chip
                      label="Clear"
                      selected={false}
                      tone="nonVeg"
                      onPress={() => {
                        cookEndAtRef.current = null;
                        setCookRunning(false);
                        setCookTimerSecs(0);
                      }}
                    />
                  ) : null}
                </View>
              </View>
            </Card>

            {/* Compact Macro Tiles + Expandable 14-Row ICMR-NIN Table */}
            <Card style={styles.card}>
              <ThemedText type="section">Nutrition Snapshot</ThemedText>
              <ThemedText type="caption" themeColor="textMuted">
                Per serving ({food.servingSize}) · ICMR-NIN estimates
              </ThemedText>
              <View style={styles.macroGrid}>
                <MacroTile label="Energy" value={`${n.caloriesKcal}`} unit="kcal" tint={theme.primarySoft} textTint={theme.primaryText} />
                <MacroTile label="Protein" value={`${n.proteinG}`} unit="g" tint={theme.vegSoft} textTint={theme.vegText} />
                <MacroTile label="Iron" value={`${n.ironMg}`} unit="mg" tint={theme.nonVegSoft} textTint={theme.nonVegText} />
                <MacroTile label="Calcium" value={`${n.calciumMg}`} unit="mg" tint={theme.infoSoft} textTint={theme.infoText} />
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: nutritionExpanded }}
                onPress={() => setNutritionExpanded((v) => !v)}
                style={[styles.expandRow, { backgroundColor: theme.backgroundElement }]}>
                <ThemedText type="smallBold" style={{ color: theme.primaryText }}>
                  {nutritionExpanded ? 'Hide full 14-nutrient table' : 'View full 14-nutrient table'}
                </ThemedText>
                <AppIcon
                  name={nutritionExpanded ? 'chevronUp' : 'chevronDown'}
                  size={15}
                  color={theme.primaryText}
                />
              </Pressable>

              {nutritionExpanded ? (
                <View style={{ gap: 6, marginTop: 4 }}>
                  <ThemedText type="smallBold">Macronutrients</ThemedText>
                  {macroRows.map((r) => (
                    <View key={r.label} style={[styles.nutRow, { borderBottomColor: theme.border }]}>
                      <ThemedText type="small" themeColor="textSecondary">
                        {r.label}
                      </ThemedText>
                      <ThemedText selectable type="smallBold" style={{ fontVariant: ['tabular-nums'] }}>
                        {r.value}
                      </ThemedText>
                    </View>
                  ))}

                  <ThemedText type="smallBold" style={{ marginTop: Spacing.two }}>
                    Vitamins & Minerals
                  </ThemedText>
                  {microRows.map((r) => (
                    <View key={r.label} style={[styles.nutRow, { borderBottomColor: theme.border }]}>
                      <ThemedText type="small" themeColor="textSecondary">
                        {r.label}
                      </ThemedText>
                      <ThemedText selectable type="smallBold" style={{ fontVariant: ['tabular-nums'] }}>
                        {r.value}
                      </ThemedText>
                    </View>
                  ))}

                  <Card tone="infoSoft" style={{ marginTop: Spacing.two }}>
                    <ThemedText type="caption" style={{ color: theme.infoText, fontWeight: '700' }}>
                      OMEGA-3 & KEY NOTE
                    </ThemedText>
                    <ThemedText type="small">{n.omega3Note}</ThemedText>
                  </Card>
                </View>
              ) : null}
            </Card>

            {/* 3-Day New-Food & Allergy Tracker */}
            {!food.isMomRecoveryFood ? (
              <Card style={styles.card}>
                <ThemedText type="section">3-Day New Food Tracker</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  Introduce one new food at a time and note how baby responded across 3 days.
                </ThemedText>

                <ThemedText type="smallBold">Days Tried</ThemedText>
                <View style={styles.badges}>
                  {[1, 2, 3].map((d) => (
                    <Chip
                      key={d}
                      label={d === 3 ? 'Day 3 (Done)' : `Day ${d}`}
                      selected={daysTried === d}
                      onPress={() => setDaysTried(d)}
                      tone="veg"
                    />
                  ))}
                </View>

                <ThemedText type="smallBold">How did baby like it?</ThemedText>
                <View style={styles.badges}>
                  <Chip label="Loved" selected={preference === 'loved'} onPress={() => setPreference('loved')} tone="veg" />
                  <Chip label="Okay" selected={preference === 'okay'} onPress={() => setPreference('okay')} tone="egg" />
                  <Chip label="Disliked" selected={preference === 'disliked'} onPress={() => setPreference('disliked')} tone="nonVeg" />
                </View>

                <ThemedText type="smallBold">Any Reaction?</ThemedText>
                <View style={styles.badges}>
                  <Chip label="None" selected={reaction === 'none'} onPress={() => setReaction('none')} tone="veg" />
                  <Chip label="Mild rash/gas" selected={reaction === 'mild'} onPress={() => setReaction('mild')} tone="egg" />
                  <Chip label="Consult Doctor" selected={reaction === 'consult_doctor'} onPress={() => setReaction('consult_doctor')} tone="nonVeg" />
                </View>

                <ClearableInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Optional note (e.g., loved warm, mild gas on day 2)"
                />

                <Button title="Save Trial Status" variant="veg" onPress={handleSaveTrial} />
              </Card>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardScreen>
      <ToastBanner
        message={toast?.message ?? null}
        hasTabBar={false}
        actionLabel={toast?.undo ? 'Undo' : undefined}
        onAction={() => {
          toast?.undo?.();
          setToast(null);
        }}
        onDismiss={() => setToast(null)}
      />
    </View>
  );
}

function MacroTile({
  label,
  value,
  unit,
  tint,
  textTint,
}: {
  label: string;
  value: string;
  unit: string;
  tint: string;
  textTint: string;
}) {
  return (
    <View style={[styles.macroTile, { backgroundColor: tint }]}>
      <ThemedText type="headline" style={{ color: textTint, fontVariant: ['tabular-nums'] }}>
        {value}
      </ThemedText>
      <ThemedText type="caption" style={{ color: textTint }}>
        {label} ({unit})
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, padding: Spacing.four, justifyContent: 'center' },
  scrollContent: { padding: Spacing.four, paddingBottom: 48, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three + 2 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  card: { gap: Spacing.two },
  heroWrap: { gap: 6 },
  heroImageBox: { position: 'relative' },
  heroImage: {
    width: '100%',
    height: 214,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
  },
  heroTopPills: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  heroCaption: { textAlign: 'center' },
  actionRow: { flexDirection: 'row', gap: Spacing.two },
  collapseHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 42 },
  prepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  progressTrack: {
    height: 7,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  checkStepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two + 2,
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  timerBox: {
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  macroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  macroTile: {
    width: '47%',
    flexGrow: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    gap: 2,
  },
  expandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    minHeight: 44,
    borderRadius: Radius.md,
  },
  nutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
});
