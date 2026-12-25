import { Image } from 'expo-image';
import { Stack, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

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
  const { triedFoods, updateTriedFood, logMeal } = useApp();
  const food = getFoodById(foodId);

  const existing = food ? triedFoods[food.id] : undefined;
  const [preference, setPreference] = useState<FoodPreference>(existing?.preference ?? 'loved');
  const [reaction, setReaction] = useState<FoodReaction>(existing?.reaction ?? 'none');
  const [daysTried, setDaysTried] = useState<number>(existing?.daysTried ?? 1);
  const [notes, setNotes] = useState<string>(existing?.notes ?? '');
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});
  const [cookTimerSecs, setCookTimerSecs] = useState<number>(0);
  const [cookRunning, setCookRunning] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!cookRunning) return;
    if (cookTimerSecs <= 0) {
      setCookRunning(false);
      setToast('Cooking timer finished! Check texture & cool slightly before serving.');
      setTimeout(() => setToast(null), 3500);
      return;
    }
    const id = setInterval(() => setCookTimerSecs((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [cookRunning, cookTimerSecs]);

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
    food.dietType === 'veg' ? 'VEGETARIAN' : food.dietType === 'eggetarian' ? 'EGGETARIAN' : 'NON-VEGETARIAN';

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

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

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

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <KeyboardScreen offset={80}>
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          style={{ backgroundColor: theme.background }}
          contentContainerStyle={styles.scrollContent}>
      <Stack.Screen options={{ title: food.isMomRecoveryFood ? 'Mom Diet' : 'Nutrition & Recipe' }} />
      <View style={styles.inner}>
        <View style={styles.badges}>
          <Badge label={dietLabel} tone={dietTone} />
          <Badge label={food.regionTag} tone="neutral" />
          <Badge label={TEXTURE_LABELS[food.texture]} tone="info" />
          {food.isMomRecoveryFood ? <Badge label="For Lactating Mom" tone="primary" /> : null}
        </View>

        <Animated.View entering={FadeInDown.duration(260)} style={styles.heroWrap}>
          <Image
            source={getMealImageSource(food)}
            contentFit="cover"
            transition={250}
            style={[styles.heroImage, { backgroundColor: theme.backgroundElement }]}
          />
          <ThemedText type="caption" themeColor="textMuted" style={styles.heroCaption}>
            {getMealPrepImageCaption(food)}
          </ThemedText>
        </Animated.View>

        <View style={{ gap: 4 }}>
          <ThemedText type="title">{food.name}</ThemedText>
          <ThemedText type="default" themeColor="textSecondary">
            {food.localNames} · {food.servingSize}
          </ThemedText>
          <ThemedText type="caption" themeColor="textMuted">
            Best for: {food.mealSlots.map((s) => MEAL_SLOT_LABELS[s]).join(', ')} · Stage{' '}
            {food.minAgeMonths}–{food.maxAgeMonths} months
          </ThemedText>
        </View>

        {!food.isMomRecoveryFood ? (
          <Button
            title="Log as Fed Today"
            icon="checkCircle"
            onPress={() => {
              logMeal(food.id, food.mealSlots[0] ?? 'lunch');
              flash(`Logged ${food.name} for today!`);
            }}
          />
        ) : null}

        {/* Safety & Allergens */}
        <Card tone={food.avoidUnder12m ? 'dangerSoft' : 'eggSoft'} style={styles.card}>
          <View style={styles.rowIcon}>
            <AppIcon
              name={food.avoidUnder12m ? 'warning' : 'shield'}
              size={19}
              color={food.avoidUnder12m ? theme.danger : theme.egg}
            />
            <ThemedText type="headline">Safety & Texture Notes</ThemedText>
          </View>
          <ThemedText type="small">{food.chokingSafetyNote}</ThemedText>
          {food.avoidUnder12m ? (
            <ThemedText type="smallBold" style={{ color: theme.danger }}>
              Under 12m reminder: {food.avoidUnder12m}
            </ThemedText>
          ) : null}
          <View style={styles.badges}>
            {food.allergens.length === 0 ? (
              <Badge label="No top common allergens" tone="veg" />
            ) : (
              food.allergens.map((a) => (
                <Badge key={a} label={`Allergen: ${ALLERGEN_LABELS[a] ?? a}`} tone="danger" />
              ))
            )}
          </View>
        </Card>

        {/* Full Nutrition Table */}
        <Card style={styles.card}>
          <ThemedText type="section">Full Nutrition Breakdown</ThemedText>
          <ThemedText type="caption" themeColor="textMuted">
            Approximate per serving ({food.servingSize}) · Based on ICMR-NIN Indian Food estimates
          </ThemedText>

          <ThemedText type="smallBold" style={{ marginTop: 4 }}>
            Macronutrients
          </ThemedText>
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
            <ThemedText type="caption" style={{ color: theme.info, fontWeight: '700' }}>
              OMEGA-3 & KEY NOTE
            </ThemedText>
            <ThemedText type="small">{n.omega3Note}</ThemedText>
          </Card>
        </Card>

        {/* Ingredients & Interactive Cooking Steps */}
        <Card style={styles.card}>
          <ThemedText type="section">Ingredients</ThemedText>
          {food.ingredients.map((ing) => (
            <View key={ing} style={styles.stepRow}>
              <AppIcon name="check" size={16} color={theme.veg} />
              <ThemedText type="default" style={{ flex: 1 }}>
                {ing}
              </ThemedText>
            </View>
          ))}

          <View style={[styles.prepHeader, { marginTop: Spacing.two }]}>
            <View style={{ flex: 1 }}>
              <ThemedText type="section">Interactive Cooking Steps</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                Tap each step to check it off as you cook
              </ThemedText>
            </View>
            {Object.values(checkedSteps).some(Boolean) ? (
              <Pressable onPress={() => setCheckedSteps({})}>
                <ThemedText type="caption" style={{ color: theme.primary, fontWeight: '700' }}>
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
                  <ThemedText type="caption" style={{ color: pct === 100 ? theme.veg : theme.primary, fontWeight: '700' }}>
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

          {/* Optional Simple Cooking Timer */}
          <View style={[styles.timerBox, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            <View style={styles.prepHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <AppIcon name="clock" size={16} color={theme.primary} />
                <ThemedText type="smallBold">Quick Cooking Timer</ThemedText>
              </View>
              <ThemedText type="headline" style={{ fontVariant: ['tabular-nums'], color: cookRunning ? theme.primary : theme.text }}>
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
                  onPress={() => setCookRunning((r) => !r)}
                />
              ) : null}
              {cookTimerSecs > 0 ? (
                <Chip
                  label="Clear"
                  selected={false}
                  tone="nonVeg"
                  onPress={() => {
                    setCookRunning(false);
                    setCookTimerSecs(0);
                  }}
                />
              ) : null}
            </View>
          </View>

          <Button
            title="Ask Care Assistant About This Dish"
            variant="secondary"
            icon="sparkles"
            size="sm"
            onPress={() => router.push('/chat')}
          />
        </Card>

        {/* 3-Day New-Food & Allergy Tracker */}
        {!food.isMomRecoveryFood ? (
          <Card style={styles.card}>
            <ThemedText type="section">3-Day New Food & Reaction Tracker</ThemedText>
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
    <ToastBanner message={toast} hasTabBar={false} onDismiss={() => setToast(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  missing: { flex: 1, padding: Spacing.four, justifyContent: 'center' },
  scrollContent: { padding: Spacing.four, paddingBottom: 48, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.four },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  toast: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  card: { gap: Spacing.two },
  heroWrap: { gap: 6 },
  heroImage: {
    width: '100%',
    height: 196,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
  },
  heroCaption: { textAlign: 'center' },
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
  rowIcon: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  stepRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
});
