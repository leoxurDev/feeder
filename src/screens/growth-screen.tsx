import { Stack } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { use, useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { GrowthSparkline } from '@/components/dashboard/growth-sparkline';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ClearableInput } from '@/components/ui/clearable-input';
import { KeyboardScreen } from '@/components/ui/keyboard-screen';
import { ToastBanner } from '@/components/ui/toast-banner';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useApp } from '@/store/app-context';
import type { GrowthEntry } from '@/types/models';
import {
  isFutureYmd,
  isValidYmd,
  parseLocalDate,
  parseStrictNumber,
  toLocalDateKey,
} from '@/utils/baby-age';

function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toLocalDateKey(d);
}

export function GrowthScreenBody() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = use(HeaderHeightContext) ?? 80;
  const { profile, growthLogs, addGrowthEntry, updateGrowthEntry, deleteGrowthEntry } = useApp();

  const sorted = [...growthLogs].sort((a, b) => a.date.localeCompare(b.date));
  const latest = sorted[sorted.length - 1] ?? null;
  const previous = sorted.length >= 2 ? sorted[sorted.length - 2] : null;
  const totalGainKg = latest && profile ? latest.weightKg - profile.birthWeightKg : null;
  let recentGPerDay: number | null = null;
  if (latest && previous) {
    const days = Math.max(
      1,
      Math.round(
        (parseLocalDate(latest.date).getTime() - parseLocalDate(previous.date).getTime()) /
          (1000 * 60 * 60 * 24)
      )
    );
    recentGPerDay = Math.round(((latest.weightKg - previous.weightKg) * 1000) / days);
  }

  const todayStr = toLocalDateKey(new Date());
  const yestStr = yesterdayKey();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(todayStr);
  const [weightKg, setWeightKg] = useState('');
  const [lengthCm, setLengthCm] = useState('');
  const [headCm, setHeadCm] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const flash = (msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(null), 2400);
  };

  const resetForm = () => {
    setEditingId(null);
    setDate(todayStr);
    setWeightKg('');
    setLengthCm('');
    setHeadCm('');
    setNote('');
    setError(null);
  };

  const startEdit = (entry: GrowthEntry) => {
    setEditingId(entry.id);
    setDate(entry.date);
    setWeightKg(String(entry.weightKg));
    setLengthCm(entry.lengthCm ? String(entry.lengthCm) : '');
    setHeadCm(entry.headCm ? String(entry.headCm) : '');
    setNote(entry.note ?? '');
    setError(null);
  };

  const handleSave = () => {
    const w = parseStrictNumber(weightKg);
    if (w === null || w < 0.5 || w > 30) {
      setError('Enter a valid weight between 0.5 kg and 30 kg.');
      return;
    }
    const cleanDate = date.trim();
    if (!isValidYmd(cleanDate) || isFutureYmd(cleanDate)) {
      setError('Use a non-future valid date in YYYY-MM-DD format (or tap Today / Yesterday).');
      return;
    }

    let validLen: number | undefined;
    if (lengthCm.trim()) {
      const len = parseStrictNumber(lengthCm);
      if (len === null || len < 25 || len > 130) {
        setError('Length must be between 25 cm and 130 cm (or leave blank).');
        return;
      }
      validLen = len;
    }

    let validHd: number | undefined;
    if (headCm.trim()) {
      const hd = parseStrictNumber(headCm);
      if (hd === null || hd < 20 || hd > 65) {
        setError('Head circumference must be between 20 cm and 65 cm (or leave blank).');
        return;
      }
      validHd = hd;
    }

    const payload = {
      date: cleanDate,
      weightKg: w,
      lengthCm: validLen,
      headCm: validHd,
      note: note.trim() || undefined,
    };

    if (editingId) {
      updateGrowthEntry(editingId, payload);
      flash('Measurement updated!');
    } else {
      addGrowthEntry(payload);
      flash('Growth measurement saved!');
    }
    resetForm();
  };

  const confirmDelete = (id: string) => {
    const doRemove = () => {
      if (editingId === id) resetForm();
      deleteGrowthEntry(id);
      flash('Measurement removed.');
    };
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm('Remove this growth measurement?')) {
        doRemove();
      }
      return;
    }
    Alert.alert('Remove measurement?', 'This entry will be removed from local storage.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: doRemove },
    ]);
  };

  return (
    <KeyboardScreen offset={headerHeight} style={{ backgroundColor: theme.background }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 36 }]}>
        <Stack.Screen options={{ title: 'Growth Tracker' }} />
        <View style={styles.inner}>
          <View style={styles.kpiRow}>
            <Card style={styles.kpiCard}>
              <ThemedText type="caption" themeColor="textMuted">
                Latest Weight
              </ThemedText>
              <ThemedText type="metric">
                {latest ? `${latest.weightKg.toFixed(2)} kg` : '--'}
              </ThemedText>
            </Card>
            <Card style={styles.kpiCard}>
              <ThemedText type="caption" themeColor="textMuted">
                Gain Since Birth
              </ThemedText>
              <ThemedText type="metric" style={{ color: theme.vegText }}>
                {totalGainKg !== null ? `${totalGainKg >= 0 ? '+' : ''}${totalGainKg.toFixed(2)}` : '--'}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {recentGPerDay !== null ? `~${recentGPerDay} g/day recent` : 'kg total'}
              </ThemedText>
            </Card>
          </View>

          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <ThemedText type="section">Weight Trend</ThemedText>
              <Badge label="WHO / IAP Visit Log" tone="veg" />
            </View>
            <GrowthSparkline entries={sorted} height={150} />
            <ThemedText type="caption" themeColor="textMuted">
              Tip: Plot your baby’s percentile curve on your pediatrician’s official WHO/IAP growth chart during vaccine visits.
            </ThemedText>
          </Card>

          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <ThemedText type="section">
                {editingId ? 'Edit Measurement' : 'Add Measurement'}
              </ThemedText>
              {editingId ? (
                <Pressable accessibilityRole="button" hitSlop={8} onPress={resetForm}>
                  <ThemedText type="caption" style={{ color: theme.primaryText, fontWeight: '700' }}>
                    Cancel Edit
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>

            <View style={styles.chipRow}>
              <Chip label="Today" selected={date === todayStr} onPress={() => setDate(todayStr)} />
              <Chip label="Yesterday" selected={date === yestStr} onPress={() => setDate(yestStr)} />
            </View>

            <View style={styles.twoCol}>
              <View style={{ flex: 1, gap: 4 }}>
                <ThemedText type="smallBold">Date (YYYY-MM-DD)</ThemedText>
                <ClearableInput value={date} onChangeText={setDate} placeholder={todayStr} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <ThemedText type="smallBold">Weight (kg) *</ThemedText>
                <ClearableInput
                  value={weightKg}
                  onChangeText={(txt) => {
                    setWeightKg(txt);
                    setError(null);
                  }}
                  placeholder="3.85"
                  keyboardType="decimal-pad"
                />
              </View>
            </View>

            <View style={styles.twoCol}>
              <View style={{ flex: 1, gap: 4 }}>
                <ThemedText type="smallBold">Length (cm)</ThemedText>
                <ClearableInput
                  value={lengthCm}
                  onChangeText={(txt) => {
                    setLengthCm(txt);
                    setError(null);
                  }}
                  placeholder="52.0"
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <ThemedText type="smallBold">Head (cm)</ThemedText>
                <ClearableInput
                  value={headCm}
                  onChangeText={(txt) => {
                    setHeadCm(txt);
                    setError(null);
                  }}
                  placeholder="35.5"
                  keyboardType="decimal-pad"
                />
              </View>
            </View>

            <ClearableInput
              value={note}
              onChangeText={setNote}
              placeholder="Optional visit note (e.g., 6-week vaccination check)"
            />

            {error ? (
              <ThemedText type="small" style={{ color: theme.dangerText }}>
                {error}
              </ThemedText>
            ) : null}

            <Button
              title={editingId ? 'Save Changes' : 'Save Growth Entry'}
              icon="checkCircle"
              variant="veg"
              onPress={handleSave}
            />
          </Card>

          <View style={styles.list}>
            <ThemedText type="section">Saved Measurements</ThemedText>
            {[...growthLogs].reverse().map((entry) => (
              <Card key={entry.id} style={styles.entryRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <ThemedText type="headline">{entry.weightKg.toFixed(2)} kg</ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    {entry.date}
                    {entry.lengthCm ? ` · ${entry.lengthCm} cm long` : ''}
                    {entry.headCm ? ` · ${entry.headCm} cm head` : ''}
                  </ThemedText>
                  {entry.note ? (
                    <ThemedText type="caption" themeColor="textMuted">
                      {entry.note}
                    </ThemedText>
                  ) : null}
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Edit measurement"
                  hitSlop={6}
                  onPress={() => startEdit(entry)}
                  style={styles.iconActionBtn}>
                  <AppIcon name="edit" size={18} color={theme.primaryText} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Delete measurement"
                  hitSlop={6}
                  onPress={() => confirmDelete(entry.id)}
                  style={styles.iconActionBtn}>
                  <AppIcon name="trash" size={18} color={theme.dangerText} />
                </Pressable>
              </Card>
            ))}
          </View>
        </View>
      </ScrollView>
      <ToastBanner message={toast} hasTabBar={false} onDismiss={() => setToast(null)} />
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: Spacing.four, paddingBottom: 48, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.four },
  card: { gap: Spacing.three },
  kpiRow: { flexDirection: 'row', gap: Spacing.three },
  kpiCard: { flex: 1, gap: 2 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  twoCol: { flexDirection: 'row', gap: Spacing.two },
  list: { gap: Spacing.two },
  entryRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  iconActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
