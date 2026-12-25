import { useMemo, useState } from 'react';
import {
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
import { ToastBanner } from '@/components/ui/toast-banner';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import {
  evaluateVaccineSchedule,
  getNextPriorityVaccines,
  type EvaluatedVaccine,
} from '@/data/indian-vaccines';
import { useTheme } from '@/hooks/use-theme';
import { requestNotificationPermission } from '@/services/notifications';
import { useApp } from '@/store/app-context';
import type { VaccineReaction } from '@/types/models';
import { toLocalDateKey } from '@/utils/baby-age';

const REACTION_OPTIONS: { id: VaccineReaction; label: string }[] = [
  { id: 'none', label: 'No side effects' },
  { id: 'mild_fever', label: 'Mild fever' },
  { id: 'sore_spot', label: 'Sore spot' },
  { id: 'fussy', label: 'Fussy / sleepy' },
  { id: 'consult_doctor', label: 'Called doctor' },
];

export function VaccineTrackerModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const {
    profile,
    settings,
    vaccineRecords,
    logVaccine,
    removeVaccineRecord,
    updateSettings,
  } = useApp();

  const [filter, setFilter] = useState<'priority' | 'all' | 'pending' | 'given'>('priority');
  const [loggingId, setLoggingId] = useState<string | null>(null);
  const [givenDate, setGivenDate] = useState(() => toLocalDateKey(new Date()));
  const [reaction, setReaction] = useState<VaccineReaction>('none');
  const [clinicNote, setClinicNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const dob = profile?.dob ?? toLocalDateKey(new Date());
  const evaluated = useMemo(
    () => evaluateVaccineSchedule(dob, vaccineRecords),
    [dob, vaccineRecords]
  );
  const priority = useMemo(
    () => getNextPriorityVaccines(dob, vaccineRecords),
    [dob, vaccineRecords]
  );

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

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const openLogForm = (entry: EvaluatedVaccine) => {
    setLoggingId(entry.item.id);
    setGivenDate(entry.record?.givenDate ?? toLocalDateKey(new Date()));
    setReaction(entry.record?.reaction ?? 'none');
    setClinicNote(entry.record?.clinicNote ?? '');
  };

  const handleSaveDose = (entry: EvaluatedVaccine) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(givenDate.trim())) {
      flash('Enter date as YYYY-MM-DD (e.g., 2026-12-25).');
      return;
    }
    logVaccine({
      vaccineId: entry.item.id,
      givenDate: givenDate.trim(),
      reaction,
      clinicNote: clinicNote.trim() || undefined,
    });
    setLoggingId(null);
    flash(`${entry.item.shortName} logged!`);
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

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <View style={[styles.topBar, { borderBottomColor: theme.border }]}>
          <View style={{ flex: 1 }}>
            <ThemedText type="subtitle">Vaccination Log (India · IAP)</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              Birth to 4–6 years · High-priority due dates
            </ThemedText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close vaccine log"
            onPress={onClose}
            style={[styles.closeBtn, { backgroundColor: theme.backgroundElement }]}>
            <AppIcon name="close" size={20} color={theme.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.inner}>
            {/* Progress & Summary Card */}
            <Card tone="primarySoft" style={styles.card}>
              <View style={styles.rowBetween}>
                <View>
                  <ThemedText type="caption" style={{ color: theme.primary, fontWeight: '700' }}>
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
                        ? `${priority.dueSoon.length} Due Soon`
                        : 'On Track'
                  }
                  tone={
                    priority.overdue.length > 0
                      ? 'danger'
                      : priority.dueSoon.length > 0
                        ? 'egg'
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
                <ThemedText type="caption" themeColor="textSecondary">
                  Next milestone: <ThemedText type="caption" style={{ fontWeight: '700' }}>{priority.nextMilestoneLabel}</ThemedText> · Target around {priority.nextMilestoneDateKey}
                </ThemedText>
              ) : null}

              <View style={[styles.reminderRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <AppIcon name="bell" size={16} color={theme.primary} />
                <ThemedText type="caption" style={{ flex: 1 }}>
                  Notify 3 days before next due vaccine
                </ThemedText>
                <Switch
                  value={!!settings.vaccineRemindersEnabled}
                  onValueChange={(v) => void handleToggleReminder(v)}
                  trackColor={{ true: theme.primary }}
                />
              </View>
            </Card>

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

            {/* Vaccine List */}
            {visibleItems.map((entry) => {
              const { item, status, dueDateKey, daysUntilDue, record } = entry;
              const isOpen = loggingId === item.id;
              const statusBadge =
                status === 'given'
                  ? { label: `Given · ${record?.givenDate}`, tone: 'veg' as const }
                  : status === 'overdue'
                    ? { label: `OVERDUE · Due ${dueDateKey}`, tone: 'danger' as const }
                    : status === 'due_soon'
                      ? {
                          label:
                            daysUntilDue <= 0
                              ? `DUE NOW · ${dueDateKey}`
                              : `Due in ${daysUntilDue}d · ${dueDateKey}`,
                          tone: 'egg' as const,
                        }
                      : { label: `Due ${dueDateKey}`, tone: 'neutral' as const };

              return (
                <Animated.View key={item.id} entering={FadeInDown.duration(200)}>
                  <Card
                    tone={status === 'overdue' ? 'dangerSoft' : status === 'given' ? 'vegSoft' : 'surface'}
                    style={styles.card}>
                    <View style={styles.rowBetween}>
                      <View style={styles.badgeGroup}>
                        <Badge label={item.stageLabel} tone="primary" />
                        <Badge label={statusBadge.label} tone={statusBadge.tone} />
                        {item.uipAvailable ? <Badge label="Govt UIP Free" tone="info" /> : null}
                      </View>
                    </View>

                    <View style={{ gap: 3 }}>
                      <ThemedText type="headline">{item.name}</ThemedText>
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

                    {record && !isOpen ? (
                      <View style={[styles.recordBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                        <ThemedText type="caption" style={{ flex: 1 }}>
                          Logged on {record.givenDate}
                          {record.reaction && record.reaction !== 'none'
                            ? ` · Reaction: ${REACTION_OPTIONS.find((r) => r.id === record.reaction)?.label ?? record.reaction}`
                            : ''}
                          {record.clinicNote ? ` · ${record.clinicNote}` : ''}
                        </ThemedText>
                        <Pressable
                          onPress={() => openLogForm(entry)}
                          hitSlop={6}>
                          <ThemedText type="caption" style={{ color: theme.primary, fontWeight: '700' }}>
                            Edit
                          </ThemedText>
                        </Pressable>
                        <Pressable
                          onPress={() => {
                            removeVaccineRecord(item.id);
                            flash(`Removed ${item.shortName} record.`);
                          }}
                          hitSlop={6}>
                          <ThemedText type="caption" style={{ color: theme.danger, fontWeight: '700' }}>
                            Undo
                          </ThemedText>
                        </Pressable>
                      </View>
                    ) : null}

                    {!isOpen && !record ? (
                      <Button
                        title="Log Vaccine Given"
                        icon="checkCircle"
                        size="sm"
                        variant={status === 'overdue' ? 'danger' : 'primary'}
                        onPress={() => openLogForm(entry)}
                      />
                    ) : null}

                    {isOpen ? (
                      <View style={[styles.logForm, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                        <ThemedText type="smallBold">Date Given (YYYY-MM-DD)</ThemedText>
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
                Based on Indian Academy of Pediatrics (IAP / ACVIP) routine guidelines. Combination vaccines and brands vary by clinic — always confirm exact due dates with your pediatrician.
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

        <ToastBanner
          message={toast}
          hasTabBar={false}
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
    width: 36,
    height: 36,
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
  card: { gap: Spacing.two + 2 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    flexWrap: 'wrap',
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
