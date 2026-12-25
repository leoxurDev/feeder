import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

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
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useApp } from '@/store/app-context';
import type { BabyMood, DiaperLog, FeedLog, SpitUpLevel, UtensilType } from '@/types/models';
import {
  formatDayHeading,
  formatDuration,
  formatTimeShort,
  formatVolume,
  toLocalDateKey,
} from '@/utils/baby-age';

type TimelineFilter = 'all' | 'breast' | 'formula' | 'expressed' | 'diaper';

type TimelineEntry =
  | { kind: 'feed'; timestamp: string; dateKey: string; item: FeedLog }
  | { kind: 'diaper'; timestamp: string; dateKey: string; item: DiaperLog };

export function HistoryScreenBody() {
  const theme = useTheme();
  const { feedLogs, diaperLogs, settings, updateFeedLog, deleteFeedLog, deleteDiaperLog } = useApp();
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [toast, setToast] = useState<string | null>(null);
  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editVol, setEditVol] = useState('');
  const [editLeftMins, setEditLeftMins] = useState('');
  const [editRightMins, setEditRightMins] = useState('');
  const [editUtensil, setEditUtensil] = useState<UtensilType>('paladai');
  const [editBurped, setEditBurped] = useState(true);
  const [editSpitUp, setEditSpitUp] = useState<SpitUpLevel>('none');
  const [editMood, setEditMood] = useState<BabyMood>('calm');
  const [editNote, setEditNote] = useState('');

  const grouped = useMemo(() => {
    const entries: TimelineEntry[] = [];
    if (filter !== 'diaper') {
      feedLogs.forEach((item) => {
        if (filter !== 'all' && item.type !== filter) return;
        entries.push({
          kind: 'feed',
          timestamp: item.startedAt,
          dateKey: toLocalDateKey(item.startedAt),
          item,
        });
      });
    }
    if (filter === 'all' || filter === 'diaper') {
      diaperLogs.forEach((item) => {
        entries.push({
          kind: 'diaper',
          timestamp: item.loggedAt,
          dateKey: toLocalDateKey(item.loggedAt),
          item,
        });
      });
    }
    entries.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const map = new Map<string, TimelineEntry[]>();
    entries.forEach((e) => {
      const list = map.get(e.dateKey) ?? [];
      list.push(e);
      map.set(e.dateKey, list);
    });
    return Array.from(map.entries());
  }, [diaperLogs, feedLogs, filter]);

  const startEdit = (f: FeedLog) => {
    setEditingId(f.id);
    setEditVol(String(f.volumeMl ?? 60));
    setEditLeftMins(String(Math.round(f.leftSeconds / 60)));
    setEditRightMins(String(Math.round(f.rightSeconds / 60)));
    setEditUtensil(f.utensil);
    setEditBurped(f.burped);
    setEditSpitUp(f.spitUp);
    setEditMood(f.mood);
    setEditNote(f.note ?? '');
  };

  const saveEdit = (f: FeedLog) => {
    if (f.type === 'breast') {
      const l = Math.max(0, Number.parseInt(editLeftMins, 10) || 0);
      const r = Math.max(0, Number.parseInt(editRightMins, 10) || 0);
      updateFeedLog(f.id, {
        leftSeconds: l * 60,
        rightSeconds: r * 60,
        burped: editBurped,
        spitUp: editSpitUp,
        mood: editMood,
        note: editNote.trim() || undefined,
      });
    } else {
      const v = Math.max(5, Number.parseInt(editVol, 10) || 60);
      updateFeedLog(f.id, {
        volumeMl: v,
        utensil: editUtensil,
        burped: editBurped,
        spitUp: editSpitUp,
        mood: editMood,
        note: editNote.trim() || undefined,
      });
    }
    setEditingId(null);
    flash('Feed log updated!');
  };

  const confirmDelete = (entry: TimelineEntry) => {
    const perform = () => {
      if (entry.kind === 'feed') {
        deleteFeedLog(entry.item.id);
        flash('Feed log deleted.');
      } else {
        deleteDiaperLog(entry.item.id);
        flash('Diaper log deleted.');
      }
    };

    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm('Delete this entry from local storage?')) {
        perform();
      }
      return;
    }
    Alert.alert('Delete entry?', 'This removes the log from local storage immediately.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: perform },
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
      <Stack.Screen options={{ title: 'Full History' }} />
      <View style={styles.inner}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
          <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label="Breast" selected={filter === 'breast'} onPress={() => setFilter('breast')} />
          <Chip label="Formula" selected={filter === 'formula'} onPress={() => setFilter('formula')} />
          <Chip label="Expressed" selected={filter === 'expressed'} onPress={() => setFilter('expressed')} tone="veg" />
          <Chip label="Diapers" selected={filter === 'diaper'} onPress={() => setFilter('diaper')} tone="egg" />
        </ScrollView>

        {grouped.length === 0 ? (
          <EmptyState
            icon="calendar"
            title="No logs match this filter"
            description="Start logging milk feeds or diapers in the Log tab to see your timeline here."
          />
        ) : (
          grouped.map(([dateKey, entries]) => (
            <View key={dateKey} style={styles.dayGroup}>
              <ThemedText type="section">{formatDayHeading(dateKey)}</ThemedText>
              {entries.map((entry) => {
                if (entry.kind === 'feed') {
                  const f = entry.item;
                  const isEditing = editingId === f.id;
                  const detail =
                    f.type === 'breast'
                      ? `L ${formatDuration(f.leftSeconds)} · R ${formatDuration(f.rightSeconds)}`
                      : `${f.volumeMl ? formatVolume(f.volumeMl, settings.volumeUnit) : '--'} via ${f.utensil.replace('_', '-')}`;
                  return (
                    <Card key={f.id} style={styles.editCard}>
                      <View style={styles.rowCard}>
                        <View style={{ flex: 1, gap: 4 }}>
                          <View style={styles.badgeRow}>
                            <Badge
                              label={f.type.toUpperCase()}
                              tone={f.type === 'breast' ? 'primary' : f.type === 'expressed' ? 'veg' : 'info'}
                            />
                            <ThemedText type="caption" themeColor="textMuted">
                              {formatTimeShort(f.startedAt)}
                            </ThemedText>
                            {f.burped ? <Badge label="Burped" tone="neutral" /> : null}
                            {f.spitUp !== 'none' ? <Badge label={`Spit-up: ${f.spitUp}`} tone="egg" /> : null}
                          </View>
                          <ThemedText type="headline">{detail}</ThemedText>
                          {f.formulaNote ? (
                            <ThemedText type="caption" themeColor="textSecondary">
                              Mix: {f.formulaNote}
                            </ThemedText>
                          ) : null}
                          {f.note ? (
                            <ThemedText type="caption" themeColor="textSecondary">
                              {f.note}
                            </ThemedText>
                          ) : null}
                        </View>
                        <View style={styles.actions}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Edit feed log"
                            onPress={() => (isEditing ? setEditingId(null) : startEdit(f))}
                            style={styles.delBtn}>
                            <AppIcon name={isEditing ? 'close' : 'edit'} size={18} color={theme.primary} />
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Delete feed log"
                            onPress={() => confirmDelete(entry)}
                            style={styles.delBtn}>
                            <AppIcon name="trash" size={18} color={theme.danger} />
                          </Pressable>
                        </View>
                      </View>

                      {isEditing ? (
                        <View style={[styles.editor, { borderTopColor: theme.border }]}>
                          {f.type === 'breast' ? (
                            <View style={styles.twoCol}>
                              <View style={{ flex: 1, gap: 4 }}>
                                <ThemedText type="caption">Left (min)</ThemedText>
                                <ClearableInput
                                  value={editLeftMins}
                                  onChangeText={setEditLeftMins}
                                  keyboardType="number-pad"
                                />
                              </View>
                              <View style={{ flex: 1, gap: 4 }}>
                                <ThemedText type="caption">Right (min)</ThemedText>
                                <ClearableInput
                                  value={editRightMins}
                                  onChangeText={setEditRightMins}
                                  keyboardType="number-pad"
                                />
                              </View>
                            </View>
                          ) : (
                            <View style={{ gap: Spacing.two }}>
                              <View style={{ gap: 4 }}>
                                <ThemedText type="caption">Volume (ml)</ThemedText>
                                <ClearableInput
                                  value={editVol}
                                  onChangeText={setEditVol}
                                  keyboardType="number-pad"
                                />
                              </View>
                              <View style={styles.badgeRow}>
                                <Chip label="Spouted Cup" selected={editUtensil === 'paladai'} onPress={() => setEditUtensil('paladai')} tone="veg" />
                                <Chip label="Bowl & Spoon" selected={editUtensil === 'katori_spoon'} onPress={() => setEditUtensil('katori_spoon')} tone="veg" />
                                <Chip label="Bottle" selected={editUtensil === 'bottle'} onPress={() => setEditUtensil('bottle')} />
                              </View>
                            </View>
                          )}

                          <View style={styles.badgeRow}>
                            <Chip label={editBurped ? 'Burped ✓' : 'Not burped'} selected={editBurped} onPress={() => setEditBurped((b) => !b)} tone="veg" />
                            <Chip label="No spit-up" selected={editSpitUp === 'none'} onPress={() => setEditSpitUp('none')} />
                            <Chip label="Mild" selected={editSpitUp === 'mild'} onPress={() => setEditSpitUp('mild')} tone="egg" />
                            <Chip label="Heavy" selected={editSpitUp === 'heavy'} onPress={() => setEditSpitUp('heavy')} tone="nonVeg" />
                          </View>

                          <View style={styles.badgeRow}>
                            <Chip label="Calm" selected={editMood === 'calm'} onPress={() => setEditMood('calm')} />
                            <Chip label="Sleepy" selected={editMood === 'sleepy'} onPress={() => setEditMood('sleepy')} />
                            <Chip label="Fussy" selected={editMood === 'fussy'} onPress={() => setEditMood('fussy')} tone="egg" />
                          </View>

                          <ClearableInput
                            value={editNote}
                            onChangeText={setEditNote}
                            placeholder="Optional note"
                          />

                          <View style={styles.twoCol}>
                            <Button title="Cancel" variant="secondary" size="sm" onPress={() => setEditingId(null)} style={{ flex: 1 }} />
                            <Button title="Save Changes" size="sm" icon="check" onPress={() => saveEdit(f)} style={{ flex: 1 }} />
                          </View>
                        </View>
                      ) : null}
                    </Card>
                  );
                }

                const d = entry.item;
                return (
                  <Card key={d.id} tone="infoSoft" style={styles.rowCard}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.badgeRow}>
                        <Badge label={`DIAPER: ${d.type.toUpperCase()}`} tone="egg" />
                        <ThemedText type="caption" themeColor="textMuted">
                          {formatTimeShort(d.loggedAt)}
                        </ThemedText>
                      </View>
                      {d.note ? (
                        <ThemedText type="caption" themeColor="textSecondary">
                          {d.note}
                        </ThemedText>
                      ) : null}
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Delete diaper log"
                      onPress={() => confirmDelete(entry)}
                      style={styles.delBtn}>
                      <AppIcon name="trash" size={18} color={theme.danger} />
                    </Pressable>
                  </Card>
                );
              })}
            </View>
          ))
        )}
      </View>
    </ScrollView>
    <ToastBanner message={toast} hasTabBar={false} onDismiss={() => setToast(null)} />
    </KeyboardScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: Spacing.four, paddingBottom: 48, alignItems: 'center' },
  inner: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.four },
  hScroll: { gap: Spacing.two },
  dayGroup: { gap: Spacing.two },
  editCard: { gap: Spacing.two },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', alignItems: 'center' },
  delBtn: { padding: Spacing.two },
  editor: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.two },
  twoCol: { flexDirection: 'row', gap: Spacing.two },
});
