import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ClearableInput } from '@/components/ui/clearable-input';
import { KeyboardScreen } from '@/components/ui/keyboard-screen';
import { ToastBanner } from '@/components/ui/toast-banner';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import {
  evaluateVaccineSchedule,
  getNextPriorityVaccines,
  type EvaluatedVaccine,
} from '@/data/indian-vaccines';
import { useIsDarkMode, useTheme } from '@/hooks/use-theme';
import { requestNotificationPermission } from '@/services/notifications';
import { useApp } from '@/store/app-context';
import type { VaccineReaction, VaccineRecord } from '@/types/models';
import { getBabyAgeBreakdown, isFutureYmd, isValidYmd, toLocalDateKey } from '@/utils/baby-age';

const REACTION_OPTIONS: { id: VaccineReaction; label: string }[] = [
  { id: 'none', label: 'No side effects' },
  { id: 'mild_fever', label: 'Mild fever' },
  { id: 'sore_spot', label: 'Sore spot' },
  { id: 'fussy', label: 'Fussy / sleepy' },
  { id: 'consult_doctor', label: 'Called doctor' },
];

function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toLocalDateKey(d);
}

export function VaccineTrackerModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const isDark = useIsDarkMode();
  const {
    profile,
    settings,
    vaccineRecords,
    logVaccine,
    logVaccinesBatch,
    removeVaccineRecord,
    updateSettings,
  } = useApp();

  const [filter, setFilter] = useState<'priority' | 'all' | 'pending' | 'given'>('priority');
  const [loggingId, setLoggingId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [givenDate, setGivenDate] = useState(() => toLocalDateKey(new Date()));
  const [reaction, setReaction] = useState<VaccineReaction>('none');
  const [clinicNote, setClinicNote] = useState('');
  const [showUipInfo, setShowUipInfo] = useState(false);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const dob = profile?.dob ?? toLocalDateKey(new Date());
  const ageDays = getBabyAgeBreakdown(dob).totalDays;
  const evaluated = useMemo(
    () => evaluateVaccineSchedule(dob, vaccineRecords),
    [dob, vaccineRecords]
  );
  const priority = useMemo(
    () => getNextPriorityVaccines(dob, vaccineRecords),
    [dob, vaccineRecords]
  );

  const pendingBirthShots = useMemo(
    () => evaluated.filter((e) => e.item.stageLabel === 'At Birth' && e.status !== 'given'),
    [evaluated]
  );

  const pendingMilestoneGroup = useMemo(() => {
    return priority.nextMilestoneItems.filter((e) => e.status !== 'given');
  }, [priority.nextMilestoneItems]);

  const visibleItems = useMemo(() => {
    if (filter === 'given') return evaluated.filter((e) => e.status === 'given');
    if (filter === 'pending') return evaluated.filter((e) => e.status !== 'given');
    if (filter === 'priority') {
      const urgent = evaluated.filter((e) => e.status === 'overdue' || e.status === 'due_soon');
      if (urgent.length > 0) return urgent;
      return priority.nextMilestoneItems;
    }
    return evaluated;
  }, [evaluated, filter, priority.nextMilestoneItems]);

  const flash = (message: string, undo?: () => void) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, undo });
    toastTimerRef.current = setTimeout(() => setToast(null), 3200);
  };

  const openLogForm = (entry: EvaluatedVaccine) => {
    setLoggingId(entry.item.id);
    setGivenDate(entry.record?.givenDate ?? toLocalDateKey(new Date()));
    setReaction(entry.record?.reaction ?? 'none');
    setClinicNote(entry.record?.clinicNote ?? '');
  };

  const handleSaveDose = (entry: EvaluatedVaccine) => {
    const cleanDate = givenDate.trim();
    if (!isValidYmd(cleanDate) || isFutureYmd(cleanDate)) {
      flash('Enter a valid non-future date as YYYY-MM-DD (or tap Today / Yesterday).');
      return;
    }
    logVaccine({
      vaccineId: entry.item.id,
      givenDate: cleanDate,
      reaction,
      clinicNote: clinicNote.trim() || undefined,
    });
    setLoggingId(null);
    flash(`${entry.item.shortName} logged!`);
  };

  const handleBatchLog = (entries: EvaluatedVaccine[], dateStr: string, note: string) => {
    const records: VaccineRecord[] = entries.map((e) => ({
      vaccineId: e.item.id,
      givenDate: dateStr,
      reaction: 'none',
      clinicNote: note,
    }));
    logVaccinesBatch(records);
    flash(`Logged ${records.length} doses for ${dateStr}.`);
  };

  const confirmRemoveRecord = (entry: EvaluatedVaccine) => {
    const existing = entry.record;
    if (!existing) return;
    const doRemove = () => {
      removeVaccineRecord(entry.item.id);
      flash(`Removed ${entry.item.shortName}.`, () => logVaccine(existing));
    };
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm(`Remove logged dose ${entry.item.shortName}?`)) {
        doRemove();
      }
      return;
    }
    Alert.alert(`Remove ${entry.item.shortName}?`, 'You can undo right after removing.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: doRemove },
    ]);
  };

  const handleToggleReminder = async (next: boolean) => {
    if (Platform.OS === 'web') {
      updateSettings({ vaccineRemindersEnabled: next });
      flash(next ? 'Preference saved! Alerts fire on iOS & Android.' : 'Vaccine alerts turned off.');
      return;
    }
    if (next) {
      const ok = await requestNotificationPermission();
      if (!ok) {
        flash('Enable notifications in phone settings first.');
        return;
      }
    }
    updateSettings({ vaccineRemindersEnabled: next });
    flash(next ? 'Due-date alert enabled (3 days before).' : 'Vaccine alerts turned off.');
  };

  const progressPct = Math.round((priority.completedCount / Math.max(1, priority.totalCount)) * 100);
  const todayStr = toLocalDateKey(new Date());
  const yestStr = yesterdayKey();

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <KeyboardScreen>
          <View style={[styles.topBar, { borderBottomColor: theme.border }]}>
            <View style={{ flex: 1 }}>
              <ThemedText type="subtitle">Vaccines (India · IAP)</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                Birth to 4–6 years · Routine immunization log
              </ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close vaccine log"
              hitSlop={8}
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: theme.backgroundElement }]}>
              <AppIcon name="close" size={20} color={theme.text} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag">
            <View style={styles.inner}>
              {/* Calm Birth Shots Confirmation Banner for Newborns (< 30d) */}
              {ageDays < 30 && pendingBirthShots.length > 0 ? (
                <Card tone="infoSoft" style={styles.card}>
                  <View style={styles.rowBetween}>
                    <ThemedText type="smallBold" style={{ color: theme.infoText, flex: 1 }}>
                      Were BCG, Hep B-0 & OPV-0 given at the hospital?
                    </ThemedText>
                  </View>
                  <ThemedText type="caption" themeColor="textSecondary">
                    Check your discharge card — most babies receive these at birth.
                  </ThemedText>
                  <Button
                    title="Mark birth shots given (DOB)"
                    icon="checkCircle"
                    size="sm"
                    variant="secondary"
                    onPress={() => handleBatchLog(pendingBirthShots, dob, 'Hospital birth dose')}
                  />
                </Card>
              ) : null}

              {/* Progress & Summary Card */}
              <Card tone="primarySoft" style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <ThemedText type="caption" style={{ color: theme.primaryText, fontWeight: '700' }}>
                      IMMUNIZATION PROGRESS
                    </ThemedText>
                    <ThemedText type="section">
                      {priority.completedCount} of {priority.totalCount} doses logged
                    </ThemedText>
                  </View>
                  <Badge
                    label={
                      priority.overdue.length > 0
                        ? `${priority.overdue.length} Overdue`
                        : priority.dueSoon.length > 0
                          ? ageDays < 30 && pendingBirthShots.length === priority.dueSoon.length
                            ? 'Confirm Hospital'
                            : `${priority.dueSoon.length} Due Soon`
                          : 'On Track'
                    }
                    tone={
                      priority.overdue.length > 0
                        ? 'danger'
                        : priority.dueSoon.length > 0
                          ? ageDays < 30 && pendingBirthShots.length === priority.dueSoon.length
                            ? 'info'
                            : 'egg'
                          : 'veg'
                    }
                  />
                </View>
                <View style={[styles.progressTrack, { backgroundColor: theme.surface }]}>
                  <View
                    style={{
                      width: `${progressPct}%`,
                      height: '100%',
                      backgroundColor: theme.veg,
                      borderRadius: Radius.full,
                    }}
                  />
                </View>
                {priority.nextMilestoneDateKey ? (
                  <View style={styles.rowBetween}>
                    <ThemedText type="caption" themeColor="textSecondary" style={{ flex: 1 }}>
                      Next milestone: <ThemedText type="caption" style={{ fontWeight: '700' }}>{priority.nextMilestoneLabel}</ThemedText> · {priority.nextMilestoneDateKey}
                    </ThemedText>
                    {pendingMilestoneGroup.length > 1 && priority.nextMilestoneLabel !== 'At Birth' ? (
                      <Button
                        title={`Log visit (${pendingMilestoneGroup.length})`}
                        size="sm"
                        variant="secondary"
                        onPress={() =>
                          handleBatchLog(
                            pendingMilestoneGroup,
                            todayStr,
                            `${priority.nextMilestoneLabel} visit`
                          )
                        }
                      />
                    ) : null}
                  </View>
                ) : null}

                <View style={[styles.reminderRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <AppIcon name="bell" size={16} color={theme.primaryText} />
                  <ThemedText type="caption" style={{ flex: 1 }}>
                    Notify 3 days before next due vaccine
                  </ThemedText>
                  <Switch
                    value={!!settings.vaccineRemindersEnabled}
                    onValueChange={(v) => void handleToggleReminder(v)}
                    trackColor={{ false: theme.backgroundSelected, true: theme.primary }}
                    thumbColor={isDark ? (settings.vaccineRemindersEnabled ? theme.onTint : theme.text) : '#FFFFFF'}
                  />
                </View>
              </Card>

              {/* Plain-English UIP / IAP Glossary Toggle */}
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: showUipInfo }}
                onPress={() => setShowUipInfo((v) => !v)}
                style={[styles.uipBar, { backgroundColor: theme.backgroundElement }]}>
                <AppIcon name="info" size={14} color={theme.infoText} />
                <ThemedText type="caption" style={{ flex: 1, color: theme.infoText, fontWeight: '600' }}>
                  What do UIP & IAP mean?
                </ThemedText>
                <AppIcon name={showUipInfo ? 'chevronUp' : 'chevronDown'} size={14} color={theme.infoText} />
              </Pressable>
              {showUipInfo ? (
                <Card tone="subtle" style={{ gap: 4 }}>
                  <ThemedText type="caption" themeColor="textSecondary">
                    <ThemedText type="caption" style={{ fontWeight: '700' }}>Govt UIP Free</ThemedText> = available free at Indian government clinics & PHCs (Universal Immunization Programme).
                  </ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    <ThemedText type="caption" style={{ fontWeight: '700' }}>IAP Schedule</ThemedText> = recommended routine guide from the Indian Academy of Pediatrics, including optional private-clinic vaccines.
                  </ThemedText>
                </Card>
              ) : null}

              {/* Filter Chips */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
                <Chip
                  label={`Priority (${priority.overdue.length + priority.dueSoon.length || priority.nextMilestoneItems.length})`}
                  selected={filter === 'priority'}
                  onPress={() => setFilter('priority')}
                  tone={priority.overdue.length > 0 ? 'nonVeg' : 'primary'}
                />
                <Chip label={`Pending (${priority.totalCount - priority.completedCount})`} selected={filter === 'pending'} onPress={() => setFilter('pending')} />
                <Chip label={`All (${priority.totalCount})`} selected={filter === 'all'} onPress={() => setFilter('all')} />
                <Chip label={`Given (${priority.completedCount})`} selected={filter === 'given'} onPress={() => setFilter('given')} tone="veg" />
              </ScrollView>

              {/* Slim Vaccine Cards with Expandable Details */}
              {visibleItems.map((entry) => {
                const { item, status, dueDateKey, daysUntilDue, record } = entry;
                const isOpen = loggingId === item.id;
                const detailsOpen = !!expandedIds[item.id];
                const isNewbornHospitalDose = item.stageLabel === 'At Birth' && !record;
                const statusBadge =
                  status === 'given'
                    ? { label: `Given · ${record?.givenDate}`, tone: 'veg' as const }
                    : status === 'overdue'
                      ? { label: `Overdue · ${dueDateKey}`, tone: 'danger' as const }
                      : isNewbornHospitalDose
                        ? {
                            label: ageDays < 30 ? 'Confirm hospital shot' : 'Verify birth card',
                            tone: 'info' as const,
                          }
                        : status === 'due_soon'
                          ? {
                              label:
                                daysUntilDue <= 0
                                  ? `Due now · ${dueDateKey}`
                                  : `In ${daysUntilDue}d · ${dueDateKey}`,
                              tone: 'egg' as const,
                            }
                          : { label: `Due ${dueDateKey}`, tone: 'neutral' as const };

                return (
                  <Animated.View key={item.id} entering={FadeInDown.duration(180)}>
                    <Card
                      tone={status === 'overdue' ? 'dangerSoft' : status === 'given' ? 'vegSoft' : 'surface'}
                      style={styles.card}>
                      <View style={styles.badgeGroup}>
                        <Badge label={item.stageLabel} tone="primary" />
                        <Badge label={statusBadge.label} tone={statusBadge.tone} />
                        {item.uipAvailable ? <Badge label="Govt Free" tone="info" /> : null}
                      </View>

                      <View style={styles.titleRow}>
                        <ThemedText type="headline" style={{ flex: 1 }}>
                          {item.name}
                        </ThemedText>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ expanded: detailsOpen }}
                          accessibilityLabel={detailsOpen ? `Hide details for ${item.shortName}` : `Show details for ${item.shortName}`}
                          hitSlop={8}
                          onPress={() =>
                            setExpandedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                          }
                          style={[styles.detailPill, { backgroundColor: theme.backgroundElement }]}>
                          <ThemedText type="caption" themeColor="textSecondary">
                            {detailsOpen ? 'Less' : 'Details'}
                          </ThemedText>
                        </Pressable>
                      </View>

                      {detailsOpen ? (
                        <View style={{ gap: 3 }}>
                          <ThemedText type="caption" style={{ color: theme.textSecondary, fontWeight: '600' }}>
                            Protects against: {item.protectsAgainst}
                          </ThemedText>
                          <ThemedText type="caption" themeColor="textSecondary">
                            Why it matters: {item.importance}
                          </ThemedText>
                          <ThemedText type="caption" themeColor="textMuted">
                            Method: {item.route} · Priority: {item.priority.toUpperCase()}
                          </ThemedText>
                        </View>
                      ) : null}

                      {record && !isOpen ? (
                        <View style={[styles.recordBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                          <ThemedText type="caption" style={{ flex: 1 }}>
                            {record.givenDate}
                            {record.reaction && record.reaction !== 'none'
                              ? ` · ${REACTION_OPTIONS.find((r) => r.id === record.reaction)?.label ?? record.reaction}`
                              : ''}
                            {record.clinicNote ? ` · ${record.clinicNote}` : ''}
                          </ThemedText>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Edit ${item.shortName} record`}
                            onPress={() => openLogForm(entry)}
                            hitSlop={8}>
                            <ThemedText type="caption" style={{ color: theme.primaryText, fontWeight: '700' }}>
                              Edit
                            </ThemedText>
                          </Pressable>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Remove ${item.shortName} record`}
                            onPress={() => confirmRemoveRecord(entry)}
                            hitSlop={8}>
                            <ThemedText type="caption" style={{ color: theme.dangerText, fontWeight: '700' }}>
                              Remove
                            </ThemedText>
                          </Pressable>
                        </View>
                      ) : null}

                      {!isOpen && !record ? (
                        <Button
                          title={isNewbornHospitalDose ? 'Confirm Given' : 'Log Vaccine Given'}
                          icon="checkCircle"
                          size="sm"
                          variant={status === 'overdue' ? 'danger' : 'primary'}
                          onPress={() => openLogForm(entry)}
                        />
                      ) : null}

                      {isOpen ? (
                        <View style={[styles.logForm, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                          <ThemedText type="smallBold">Date Given</ThemedText>
                          <View style={styles.badgeGroup}>
                            <Chip label="Today" selected={givenDate === todayStr} onPress={() => setGivenDate(todayStr)} />
                            <Chip label="Yesterday" selected={givenDate === yestStr} onPress={() => setGivenDate(yestStr)} />
                            <Chip label="Birth Date" selected={givenDate === dob} onPress={() => setGivenDate(dob)} />
                          </View>
                          <ClearableInput
                            value={givenDate}
                            onChangeText={setGivenDate}
                            placeholder="YYYY-MM-DD"
                          />
                          <ThemedText type="smallBold">Any Reaction After Dose?</ThemedText>
                          <View style={styles.badgeGroup}>
                            {REACTION_OPTIONS.map((opt) => (
                              <Chip
                                key={opt.id}
                                label={opt.label}
                                selected={reaction === opt.id}
                                onPress={() => setReaction(opt.id)}
                                tone={opt.id === 'none' ? 'veg' : opt.id === 'consult_doctor' ? 'nonVeg' : 'egg'}
                              />
                            ))}
                          </View>
                          <ClearableInput
                            value={clinicNote}
                            onChangeText={setClinicNote}
                            placeholder="Optional clinic, brand, or batch note"
                          />
                          <View style={styles.btnRow}>
                            <Button
                              title="Cancel"
                              variant="secondary"
                              size="sm"
                              onPress={() => setLoggingId(null)}
                              style={{ flex: 1 }}
                            />
                            <Button
                              title="Save Dose"
                              icon="check"
                              size="sm"
                              variant="veg"
                              onPress={() => handleSaveDose(entry)}
                              style={{ flex: 1.5 }}
                            />
                          </View>
                        </View>
                      ) : null}
                    </Card>
                  </Animated.View>
                );
              })}

              <View style={styles.footerWrap}>
                <ThemedText type="caption" themeColor="textMuted" style={{ textAlign: 'center' }}>
                  Based on IAP / ACVIP guidelines. Confirm brands and catch-up dates with your pediatrician. Turn this tracker back on anytime in Baby → Settings.
                </ThemedText>
                <Button
                  title="Hide Vaccine Tracker"
                  variant="ghost"
                  size="sm"
                  onPress={() => {
                    updateSettings({ vaccineTrackingEnabled: false });
                    onClose();
                  }}
                />
              </View>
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
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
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
  scrollContent: {
    padding: Spacing.four,
    paddingBottom: 96,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
  },
  card: { gap: Spacing.two },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    flexWrap: 'wrap',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  detailPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    minHeight: 34,
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  uipBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    minHeight: 42,
    borderRadius: Radius.md,
  },
  badgeGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  progressTrack: { height: 8, borderRadius: Radius.full, overflow: 'hidden' },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  hScroll: { gap: Spacing.two, paddingVertical: 2 },
  recordBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  logForm: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  btnRow: { flexDirection: 'row', gap: Spacing.two },
  footerWrap: { gap: Spacing.two, paddingTop: Spacing.two, alignItems: 'center' },
});
