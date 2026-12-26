import { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ClearableInput } from '@/components/ui/clearable-input';
import { KeyboardScreen } from '@/components/ui/keyboard-screen';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { BabyProfile } from '@/types/models';
import { getBabyAgeBreakdown } from '@/utils/baby-age';

const PANTRY_PRODUCE = [
  'Carrot',
  'Potato',
  'Sweet Potato',
  'Pumpkin',
  'Spinach',
  'Tomato',
  'Green Beans',
  'Beetroot',
  'Banana',
  'Apple',
];
const PANTRY_GRAINS = [
  'Rice',
  'Finger Millet',
  'Oats',
  'Semolina',
  'Yellow Moong Lentils',
  'Whole Wheat Flour',
];
const PANTRY_DAIRY = ['Curd', 'Cottage Cheese (Paneer)', 'Ghee'];
const PANTRY_EGG = ['Egg'];
const PANTRY_NONVEG = ['Chicken', 'Mild White Fish'];

export function buildKitchenPrompt(
  items: string[],
  profile: BabyProfile | null
): string {
  const regionLabel =
    profile?.regionPreference === 'south_india'
      ? 'South Indian'
      : profile?.regionPreference === 'north_india'
        ? 'North Indian'
        : 'South or North Indian';

  if (!profile) {
    return `I have these items at home: ${items.join(', ')}. Please suggest 1–2 age-safe ${regionLabel} baby or toddler meal ideas with texture advice and key nutrients (iron, protein, calcium, vitamins). Ask baby's exact age if helpful.`;
  }

  const age = getBabyAgeBreakdown(profile.dob);
  if (age.months < 6) {
    return `I have these items at home: ${items.join(', ')}. My baby is ${age.label} (under 6 months), so baby only drinks milk. Please suggest a nourishing ${regionLabel} meal I can cook for myself to support recovery and milk supply, plus its key nutrients.`;
  }

  return `I have these items at home: ${items.join(', ')}. Please suggest 1–2 age-safe ${regionLabel} meal recipes for a ${age.label} baby, with safe texture tips, cooking steps, and key nutrients (iron, protein, calcium, vitamins).`;
}

export function PantrySheet({
  visible,
  onClose,
  profile,
  onSubmitItems,
}: {
  visible: boolean;
  onClose: () => void;
  profile: BabyProfile | null;
  onSubmitItems: (items: string[]) => void;
}) {
  const theme = useTheme();
  const [selected, setSelected] = useState<string[]>([]);
  const [custom, setCustom] = useState('');

  const diet = profile?.dietPreference ?? 'non_veg';
  const proteinOptions = useMemo(() => {
    if (diet === 'veg') return PANTRY_DAIRY;
    if (diet === 'eggetarian') return [...PANTRY_DAIRY, ...PANTRY_EGG];
    return [...PANTRY_DAIRY, ...PANTRY_EGG, ...PANTRY_NONVEG];
  }, [diet]);

  // Prune hidden egg/non-veg items if diet preference changes.
  useEffect(() => {
    const allowed = new Set([...PANTRY_PRODUCE, ...PANTRY_GRAINS, ...proteinOptions]);
    setSelected((prev) => prev.filter((item) => allowed.has(item)));
  }, [proteinOptions]);

  const age = profile ? getBabyAgeBreakdown(profile.dob) : null;
  const isUnder6m = age !== null && age.months < 6;

  const parsedExtras = useMemo(() => {
    const seen = new Set(selected.map((s) => s.toLowerCase()));
    const out: string[] = [];
    for (const part of custom.split(',')) {
      const clean = part.trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        out.push(clean);
      }
    }
    return out;
  }, [custom, selected]);

  const allItems = [...selected, ...parsedExtras];

  const toggleItem = (item: string) => {
    setSelected((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSubmit = () => {
    if (allItems.length === 0) return;
    onSubmitItems(allItems);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <KeyboardScreen>
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <View style={{ flex: 1 }}>
              <ThemedText type="subtitle">My Kitchen</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {isUnder6m
                  ? 'Under 6m: suggests nourishing meals for mom'
                  : 'Pick items you have for age-safe recipes'}
              </ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close kitchen picker"
              hitSlop={8}
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.backgroundElement }]}>
              <AppIcon name="close" size={20} color={theme.text} />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={styles.scrollContent}>
            <View style={styles.inner}>
              <ThemedText type="caption" style={[styles.groupLabel, { color: theme.vegText }]}>
                PRODUCE & FRUIT
              </ThemedText>
              <View style={styles.chips}>
                {PANTRY_PRODUCE.map((item) => (
                  <Chip
                    key={item}
                    label={item}
                    selected={selected.includes(item)}
                    onPress={() => toggleItem(item)}
                    tone="veg"
                  />
                ))}
              </View>

              <ThemedText type="caption" style={[styles.groupLabel, { color: theme.primaryText }]}>
                GRAINS & LENTILS
              </ThemedText>
              <View style={styles.chips}>
                {PANTRY_GRAINS.map((item) => (
                  <Chip
                    key={item}
                    label={item}
                    selected={selected.includes(item)}
                    onPress={() => toggleItem(item)}
                    tone="primary"
                  />
                ))}
              </View>

              <ThemedText type="caption" style={[styles.groupLabel, { color: theme.eggText }]}>
                {diet === 'veg' ? 'DAIRY' : diet === 'eggetarian' ? 'DAIRY & EGG' : 'DAIRY, EGG & NON-VEG'}
              </ThemedText>
              <View style={styles.chips}>
                {proteinOptions.map((item) => (
                  <Chip
                    key={item}
                    label={item}
                    selected={selected.includes(item)}
                    onPress={() => toggleItem(item)}
                    tone={item === 'Chicken' || item === 'Mild White Fish' ? 'nonVeg' : 'egg'}
                  />
                ))}
              </View>

              <ThemedText type="caption" style={[styles.groupLabel, { color: theme.textSecondary }]}>
                OTHER ITEMS
              </ThemedText>
              <ClearableInput
                value={custom}
                onChangeText={setCustom}
                surfaceTone="surface"
                maxLength={140}
                placeholder="Bottle gourd, drumstick, sweet corn..."
              />
            </View>
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: theme.border, backgroundColor: theme.surface }]}>
            {allItems.length > 0 ? (
              <Button
                title="Clear"
                variant="ghost"
                size="sm"
                onPress={() => {
                  setSelected([]);
                  setCustom('');
                }}
              />
            ) : null}
            <Button
              title={
                isUnder6m
                  ? `Suggest Mom Meal (${allItems.length})`
                  : `Suggest Recipe (${allItems.length})`
              }
              icon="sparkles"
              disabled={allItems.length === 0}
              onPress={handleSubmit}
              style={{ flex: 1 }}
            />
          </View>
        </KeyboardScreen>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    padding: Spacing.four,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  groupLabel: {
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: 4,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderTopWidth: 1,
  },
});
