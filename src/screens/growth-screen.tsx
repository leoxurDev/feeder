import { Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { GrowthSparkline } from '@/components/dashboard/growth-sparkline';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ClearableInput } from '@/components/ui/clearable-input';
import { KeyboardScreen } from '@/components/ui/keyboard-screen';
import { ToastBanner } from '@/components/ui/toast-banner';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useApp } from '@/store/app-context';
import { parseLocalDate, toLocalDateKey } from '@/utils/baby-age';

export function GrowthScreenBody() {
  const theme = useTheme();
  const { profile, growthLogs, addGrowthEntry, deleteGrowthEntry } = useApp();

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

  const [date, setDate] = useState(toLocalDateKey(new Date()));
  const [weightKg, setWeightKg] = useState('');
  const [lengthCm, setLengthCm] = useState('');
  const [headCm, setHeadCm] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const handleAdd = () => {
    const w = Number.parseFloat(weightKg);
    if (!Number.isFinite(w) || w < 0.5 || w > 30) {
      setError('Enter a valid weight in kg (e.g., 3.85).');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      setError('Use YYYY-MM-DD date format.');
      return;
    }
    const len = Number.parseFloat(lengthCm);
    const hd = Number.parseFloat(headCm);
    addGrowthEntry({
      date: date.trim(),
      weightKg: w,
      lengthCm: Number.isFinite(len) && len > 20 ? len : undefined,
      headCm: Number.isFinite(hd) && hd > 15 ? hd : undefined,
      note: note.trim() || undefined,
    });
    setWeightKg('');
    setLengthCm('');
    setHeadCm('');
    setNote('');
    setError(null);
    flash('Growth measurement saved!');
  };

  const confirmDelete = (id: string) => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm('Remove this growth measurement?')) {
        deleteGrowthEntry(id);
        flash('Measurement removed.');
      }
      return;
    }
    Alert.alert('Remove measurement?', 'This entry will be removed from local storage.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => { deleteGrowthEntry(id); flash('Measurement removed.'); } },
    ]);
  };

  return (
    <KeyboardScreen offset={80} style={{ backgroundColor: theme.background }}>
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.scrollContent}>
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
            <ThemedText type="metric" style={{ color: theme.veg }}>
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
            Tip: Always plot your baby’s percentile curve on your pediatrician’s official WHO/IAP growth chart during vaccine visits.
          </ThemedText>
        </Card>

        <Card style={styles.card}>
          <ThemedText type="section">Add Measurement</ThemedText>
          <View style={styles.twoCol}>
            <View style={{ flex: 1, gap: 4 }}>
              <ThemedText type="smallBold">Date (YYYY-MM-DD)</ThemedText>
              <ClearableInput value={date} onChangeText={setDate} placeholder="2026-12-25" />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <ThemedText type="smallBold">Weight (kg) *</ThemedText>
              <ClearableInput
                value={weightKg}
                onChangeText={(t) => {
                  setWeightKg(t);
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
                onChangeText={setLengthCm}
                placeholder="52.0"
                keyboardType="decimal-pad"
              />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <ThemedText type="smallBold">Head (cm)</ThemedText>
              <ClearableInput
                value={headCm}
                onChangeText={setHeadCm}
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
            <ThemedText type="small" style={{ color: theme.danger }}>
              {error}
            </ThemedText>
          ) : null}

          <Button title="Save Growth Entry" icon="checkCircle" variant="veg" onPress={handleAdd} />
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
              <Pressable onPress={() => confirmDelete(entry.id)} style={{ padding: Spacing.two }}>
                <AppIcon name="trash" size={18} color={theme.danger} />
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
  twoCol: { flexDirection: 'row', gap: Spacing.two },
  list: { gap: Spacing.two },
  entryRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
