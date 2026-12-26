import { Stack } from 'expo-router';
import { HeaderHeightContext } from 'expo-router/react-navigation';
import { use, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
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
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useApp } from '@/store/app-context';
import type {
  BabyMood,
  DiaperLog,
  DiaperType,
  FeedLog,
  FeedType,
  SpitUpLevel,
  UtensilType,
} from '@/types/models';
import {
  formatDayHeading,
  formatDuration,
  formatTimeShort,
  formatVolume,
  ML_PER_OZ,
  parseStrictNumber,
  toLocalDateKey,
} from '@/utils/baby-age';

type TimelineFilter = 'all' | 'breast' | 'formula' | 'expressed' | 'diaper';

type TimelineEntry =
  | { kind: 'feed'; timestamp: string; dateKey: string; item: FeedLog }
  | { kind: 'diaper'; timestamp: string; dateKey: string; item: DiaperLog };

export function HistoryScreenBody() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const headerHeight = use(HeaderHeightContext) ?? 80;
  const {
    feedLogs,
    diaperLogs,
    settings,
    updateFeedLog,
    deleteFeedLog,
    restoreFeedLog,
    updateDiaperLog,
    deleteDiaperLog,
    restoreDiaperLog,
  } = useApp();
  const unit = settings.volumeUnit;

  const [filter, setFilter] = useState<TimelineFilter>('all');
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

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editType, setEditType] = useState<FeedType>('breast');
  const [editStartedAt, setEditStartedAt] = useState('');
  const [editVol, setEditVol] = useState('');
  const [editFormulaNote, setEditFormulaNote] = useState('');
  const [editLeftMins, setEditLeftMins] = useState('');
  const [editRightMins, setEditRightMins] = useState('');
  const [editUtensil, setEditUtensil] = useState<UtensilType>('paladai');
  const [editBurped, setEditBurped] = useState(false);
  const [editSpitUp, setEditSpitUp] = useState<SpitUpLevel>('none');
  const [editMood, setEditMood] = useState<BabyMood>('calm');
  const [editNote, setEditNote] = useState('');

  const [editingDiaperId, setEditingDiaperId] = useState<string | null>(null);
  const [editDiaperType, setEditDiaperType] = useState<DiaperType>('wet');
  const [editDiaperNote, setEditDiaperNote] = useState('');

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

  const startEditFeed = (f: FeedLog) => {
    setEditingDiaperId(null);
    setEditingId(f.id);
    setEditType(f.type);
    setEditStartedAt(f.startedAt);
    const ml = f.volumeMl ?? 60;
    setEditVol(unit === 'oz' ? (ml / ML_PER_OZ).toFixed(1) : String(Math.round(ml)));
    setEditFormulaNote(f.formulaNote ?? '');
    setEditLeftMins(String(Math.round(f.leftSeconds / 60)));
    setEditRightMins(String(Math.round(f.rightSeconds / 60)));
    setEditUtensil(f.utensil === 'breast' ? 'paladai' : f.utensil);
    setEditBurped(f.burped);
    setEditSpitUp(f.spitUp);
    setEditMood(f.mood);
    setEditNote(f.note ?? '');
  };

  const shiftEditTime = (deltaMins: number) => {
    const baseMs = new Date(editStartedAt).getTime();
    if (!Number.isFinite(baseMs)) return;
    setEditStartedAt(new Date(baseMs + deltaMins * 60000).toISOString());
  };

  const saveEditFeed = (f: FeedLog) => {
    const startedMs = new Date(editStartedAt).getTime();
    const safeStartMs = Number.isFinite(startedMs) ? startedMs : new Date(f.startedAt).getTime();
    const nextStartedAt = Number.isFinite(safeStartMs) ? new Date(safeStartMs).toISOString() : f.startedAt;

    if (editType === 'breast') {
      const parsedL = editLeftMins.trim() ? parseStrictNumber(editLeftMins) : 0;
      const parsedR = editRightMins.trim() ? parseStrictNumber(editRightMins) : 0;
      if (parsedL === null || parsedR === null || !Number.isInteger(parsedL) || !Number.isInteger(parsedR)) {
        flash('Enter whole minutes (0–180) for left and right sides.');
        return;
      }
      const l = Math.max(0, Math.min(180, parsedL));
      const r = Math.max(0, Math.min(180, parsedR));
      updateFeedLog(f.id, {
        type: 'breast',
        startedAt: nextStartedAt,
        endedAt: new Date(new Date(nextStartedAt).getTime() + (l + r) * 60000).toISOString(),
        leftSeconds: l * 60,
        rightSeconds: r * 60,
        volumeMl: undefined,
        utensil: 'breast',
        formulaNote: undefined,
        burped: editBurped,
        spitUp: editSpitUp,
        mood: editMood,
        note: editNote.trim() || undefined,
      });
    } else {
      const rawVal = parseStrictNumber(editVol);
      if (rawVal === null) {
        flash(`Enter a valid volume in ${unit}.`);
        return;
      }
      const mlVal = Math.round(unit === 'oz' ? rawVal * ML_PER_OZ : rawVal);
      const safeMl = Math.max(5, Math.min(400, mlVal));
      const prevDurationMs = Math.max(60_000, new Date(f.endedAt).getTime() - new Date(f.startedAt).getTime());
      const durationMs = Number.isFinite(prevDurationMs) && prevDurationMs <= 3 * 3600_000 ? prevDurationMs : 12 * 60_000;
      updateFeedLog(f.id, {
        type: editType,
        startedAt: nextStartedAt,
        endedAt: new Date(new Date(nextStartedAt).getTime() + durationMs).toISOString(),
        leftSeconds: 0,
        rightSeconds: 0,
        volumeMl: safeMl,
        utensil: editUtensil,
        formulaNote: editType === 'formula' && editFormulaNote.trim() ? editFormulaNote.trim() : undefined,
        burped: editBurped,
        spitUp: editSpitUp,
        mood: editMood,
        note: editNote.trim() || undefined,
      });
    }
    setEditingId(null);
    flash('Feed log updated!');
  };

  const startEditDiaper = (d: DiaperLog) => {
    setEditingId(null);
    setEditingDiaperId(d.id);
    setEditDiaperType(d.type);
    setEditDiaperNote(d.note ?? '');
  };

  const saveEditDiaper = (d: DiaperLog) => {
    updateDiaperLog(d.id, {
      type: editDiaperType,
      note: editDiaperNote.trim() || undefined,
    });
    setEditingDiaperId(null);
    flash('Diaper log updated!');
  };

  const confirmDelete = (entry: TimelineEntry) => {
    const perform = () => {
      if (entry.kind === 'feed') {
        deleteFeedLog(entry.item.id);
        flash('Feed log deleted.', () => restoreFeedLog(entry.item));
      } else {
        deleteDiaperLog(entry.item.id);
        flash('Diaper log deleted.', () => restoreDiaperLog(entry.item));
      }
    };

    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm('Delete this entry? You can undo right after.')) {
        perform();
      }
      return;
    }
    Alert.alert('Delete entry?', 'You can tap Undo right after deleting.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: perform },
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
        <Stack.Screen options={{ title: 'Full History' }} />
        <View style={styles.inner}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
            <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
            <Chip label="Breast" selected={filter === 'breast'} onPress={() => setFilter('breast')} />
            <Chip label="Formula" selected={filter === 'formula'} onPress={() => setFilter('formula')} tone="info" />
            <Chip label="Expressed" selected={filter === 'expressed'} onPress={() => setFilter('expressed')} tone="veg" />
            <Chip label="Diapers" selected={filter === 'diaper'} onPress={() => setFilter('diaper')} tone="info" />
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
                        : `${f.volumeMl ? formatVolume(f.volumeMl, unit) : '--'} via ${f.utensil === 'paladai' ? 'spouted cup' : f.utensil === 'katori_spoon' ? 'bowl & spoon' : f.utensil}`;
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
                              {f.spitUp !== 'none' ? (
                                <Badge
                                  label={`Spit-up: ${f.spitUp === 'mild' ? 'Little' : 'Lot'}`}
                                  tone="egg"
                                />
                              ) : null}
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
                              hitSlop={6}
                              onPress={() => (isEditing ? setEditingId(null) : startEditFeed(f))}
                              style={styles.delBtn}>
                              <AppIcon name={isEditing ? 'close' : 'edit'} size={18} color={theme.primaryText} />
                            </Pressable>
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel="Delete feed log"
                              hitSlop={6}
                              onPress={() => confirmDelete(entry)}
                              style={styles.delBtn}>
                              <AppIcon name="trash" size={18} color={theme.dangerText} />
                            </Pressable>
                          </View>
                        </View>

                        {isEditing ? (
                          <View style={[styles.editor, { borderTopColor: theme.border }]}>
                            <View style={styles.badgeRow}>
                              <Chip label="Breast" selected={editType === 'breast'} onPress={() => setEditType('breast')} />
                              <Chip label="Formula" selected={editType === 'formula'} onPress={() => setEditType('formula')} tone="info" />
                              <Chip label="Expressed" selected={editType === 'expressed'} onPress={() => setEditType('expressed')} tone="veg" />
                            </View>

                            <View style={styles.timeAdjustRow}>
                              <ThemedText type="caption" style={{ flex: 1 }}>
                                Start: {formatTimeShort(editStartedAt)}
                              </ThemedText>
                              <Chip label="−15m" selected={false} onPress={() => shiftEditTime(-15)} />
                              <Chip label="+15m" selected={false} onPress={() => shiftEditTime(15)} />
                            </View>

                            {editType === 'breast' ? (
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
                                  <ThemedText type="caption">
                                    Volume ({unit})
                                  </ThemedText>
                                  <ClearableInput
                                    value={editVol}
                                    onChangeText={setEditVol}
                                    keyboardType="decimal-pad"
                                  />
                                </View>
                                <View style={styles.badgeRow}>
                                  <Chip label="Spouted Cup" selected={editUtensil === 'paladai'} onPress={() => setEditUtensil('paladai')} tone="veg" />
                                  <Chip label="Bowl & Spoon" selected={editUtensil === 'katori_spoon'} onPress={() => setEditUtensil('katori_spoon')} tone="veg" />
                                  <Chip label="Bottle" selected={editUtensil === 'bottle'} onPress={() => setEditUtensil('bottle')} />
                                </View>
                                {editType === 'formula' ? (
                                  <ClearableInput
                                    value={editFormulaNote}
                                    onChangeText={setEditFormulaNote}
                                    placeholder="Formula brand / scoop ratio"
                                  />
                                ) : null}
                              </View>
                            )}

                            <View style={styles.badgeRow}>
                              <Chip label={editBurped ? 'Burped ✓' : 'Not burped'} selected={editBurped} onPress={() => setEditBurped((b) => !b)} tone="veg" />
                              <Chip label="None" selected={editSpitUp === 'none'} onPress={() => setEditSpitUp('none')} />
                              <Chip label="Little" selected={editSpitUp === 'mild'} onPress={() => setEditSpitUp('mild')} tone="egg" />
                              <Chip label="Lot" selected={editSpitUp === 'heavy'} onPress={() => setEditSpitUp('heavy')} tone="nonVeg" />
                            </View>

                            <View style={styles.badgeRow}>
                              <Chip label="Happy" selected={editMood === 'calm'} onPress={() => setEditMood('calm')} />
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
                              <Button title="Save Changes" size="sm" icon="check" onPress={() => saveEditFeed(f)} style={{ flex: 1 }} />
                            </View>
                          </View>
                        ) : null}
                      </Card>
                    );
                  }

                  const d = entry.item;
                  const isEditingDiaper = editingDiaperId === d.id;
                  return (
                    <Card key={d.id} tone="infoSoft" style={styles.editCard}>
                      <View style={styles.rowCard}>
                        <View style={{ flex: 1, gap: 2 }}>
                          <View style={styles.badgeRow}>
                            <Badge label={`DIAPER: ${d.type.toUpperCase()}`} tone="info" />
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
                        <View style={styles.actions}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Edit diaper log"
                            hitSlop={6}
                            onPress={() => (isEditingDiaper ? setEditingDiaperId(null) : startEditDiaper(d))}
                            style={styles.delBtn}>
                            <AppIcon name={isEditingDiaper ? 'close' : 'edit'} size={18} color={theme.infoText} />
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Delete diaper log"
                            hitSlop={6}
                            onPress={() => confirmDelete(entry)}
                            style={styles.delBtn}>
                            <AppIcon name="trash" size={18} color={theme.dangerText} />
                          </Pressable>
                        </View>
                      </View>
                      {isEditingDiaper ? (
                        <View style={[styles.editor, { borderTopColor: theme.border }]}>
                          <View style={styles.badgeRow}>
                            <Chip label="Wet" selected={editDiaperType === 'wet'} onPress={() => setEditDiaperType('wet')} tone="info" />
                            <Chip label="Dirty" selected={editDiaperType === 'dirty'} onPress={() => setEditDiaperType('dirty')} tone="egg" />
                            <Chip label="Both" selected={editDiaperType === 'both'} onPress={() => setEditDiaperType('both')} tone="veg" />
                          </View>
                          <ClearableInput
                            value={editDiaperNote}
                            onChangeText={setEditDiaperNote}
                            surfaceTone="surface"
                            placeholder="Optional stool color or rash note"
                          />
                          <View style={styles.twoCol}>
                            <Button title="Cancel" variant="secondary" size="sm" onPress={() => setEditingDiaperId(null)} style={{ flex: 1 }} />
                            <Button title="Save" size="sm" icon="check" onPress={() => saveEditDiaper(d)} style={{ flex: 1 }} />
                          </View>
                        </View>
                      ) : null}
                    </Card>
                  );
                })}
              </View>
            ))
          )}
        </View>
      </ScrollView>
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
  timeAdjustRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actions: { flexDirection: 'row', alignItems: 'center' },
  delBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editor: { borderTopWidth: 1, paddingTop: Spacing.three, gap: Spacing.two },
  twoCol: { flexDirection: 'row', gap: Spacing.two },
});
