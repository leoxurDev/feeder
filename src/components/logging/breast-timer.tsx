import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Alert, AppState, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { ClearableInput } from '@/components/ui/clearable-input';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { requestNotificationPermission } from '@/services/notifications';
import { useApp } from '@/store/app-context';
import type { BabyMood, BreastSide, FeedLog, SpitUpLevel } from '@/types/models';
import { formatTimerClock } from '@/utils/baby-age';

export function BreastTimer({
  recommendedSide,
  onSaved,
}: {
  recommendedSide: BreastSide;
  onSaved?: (saved: FeedLog) => void;
}) {
  const theme = useTheme();
  const {
    activeTimer,
    startOrResumeTimer,
    pauseTimer,
    switchTimerSide,
    updateActiveTimerDraft,
    discardTimer,
    finishTimerAndSave,
  } = useApp();

  const [, setTick] = useState(0);
  const burped = activeTimer?.draftBurped ?? false;
  const spitUp: SpitUpLevel = activeTimer?.draftSpitUp ?? 'none';
  const mood: BabyMood = activeTimer?.draftMood ?? 'calm';
  const note = activeTimer?.draftNote ?? '';
  const [showComfort, setShowComfort] = useState(false);
  const [askedNotif, setAskedNotif] = useState(false);

  const setBurped = (v: boolean) => updateActiveTimerDraft({ draftBurped: v });
  const setSpitUp = (v: SpitUpLevel) => updateActiveTimerDraft({ draftSpitUp: v });
  const setMood = (v: BabyMood) => updateActiveTimerDraft({ draftMood: v });
  const setNote = (v: string) => updateActiveTimerDraft({ draftNote: v });

  useEffect(() => {
    if (!activeTimer?.isRunning) return;
    const id = setInterval(() => setTick((n) => n + 1), 1000);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        setTick((n) => n + 1);
      }
    });
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [activeTimer?.isRunning]);

  const nowMs = Date.now();
  const runningElapsed =
    activeTimer?.isRunning && activeTimer.segmentStartedAt
      ? Math.max(0, Math.floor((nowMs - activeTimer.segmentStartedAt) / 1000))
      : 0;

  const leftSecs =
    (activeTimer?.leftAccumulatedSeconds ?? 0) +
    (activeTimer?.activeSide === 'left' ? runningElapsed : 0);
  const rightSecs =
    (activeTimer?.rightAccumulatedSeconds ?? 0) +
    (activeTimer?.activeSide === 'right' ? runningElapsed : 0);
  const totalSecs = leftSecs + rightSecs;

  const tapFeedback = () => {
    if (Platform.OS === 'ios') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    }
  };

  const ensureNotifPermissionOnce = () => {
    if (askedNotif || Platform.OS === 'web') return;
    setAskedNotif(true);
    void requestNotificationPermission().catch(() => undefined);
  };

  const handleSidePress = (side: BreastSide) => {
    tapFeedback();
    if (!activeTimer) {
      ensureNotifPermissionOnce();
      startOrResumeTimer(side);
    } else if (activeTimer.activeSide === side) {
      if (activeTimer.isRunning) {
        pauseTimer();
      } else {
        startOrResumeTimer(side);
      }
    } else {
      switchTimerSide(side);
    }
  };

  const commitFinish = () => {
    tapFeedback();
    const saved = finishTimerAndSave({
      burped,
      spitUp,
      mood,
      note: note.trim() || undefined,
    });
    if (saved) {
      if (Platform.OS === 'ios') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      }
      setShowComfort(false);
      onSaved?.(saved);
    }
  };

  const handleFinish = () => {
    if (totalSecs > 90 * 60) {
      const mins = Math.round(totalSecs / 60);
      if (Platform.OS === 'web') {
        if (
          typeof window === 'undefined' ||
          window.confirm(
            `This timer has run for ${mins} minutes. Save it as-is? (You can edit the duration in History afterward.)`
          )
        ) {
          commitFinish();
        }
        return;
      }
      Alert.alert(
        `Long session (${mins} min)`,
        'Did you forget to pause? You can save now and shorten the duration in History, or keep editing.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Save & Adjust Later', onPress: commitFinish },
        ]
      );
      return;
    }
    commitFinish();
  };

  const handleDiscard = () => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || window.confirm('Discard this nursing session without saving?')) {
        discardTimer();
      }
      return;
    }
    Alert.alert('Discard active timer?', 'This nursing session will not be saved.', [
      { text: 'Keep timing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: discardTimer },
    ]);
  };

  const moodLabel = mood === 'calm' ? 'Happy' : mood === 'sleepy' ? 'Sleepy' : 'Fussy';
  const spitLabel = spitUp === 'none' ? 'No spit-up' : spitUp === 'mild' ? 'Little spit-up' : 'Lot spit-up';
  const comfortSummary = `${moodLabel} · ${burped ? 'Burped' : 'Not burped'} · ${spitLabel}`;

  return (
    <Card tone="primarySoft" style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <ThemedText type="headline">Nursing Timer</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {activeTimer
              ? activeTimer.isRunning
                ? `Timing ${activeTimer.activeSide === 'left' ? 'Left' : 'Right'} · runs in background`
                : 'Paused · tap Resume or either side'
              : `Try ${recommendedSide === 'left' ? 'Left' : 'Right'} first`}
          </ThemedText>
        </View>
        {activeTimer?.isRunning ? <Badge label="LIVE" tone="veg" /> : <Badge label="AUTO-SAVE" tone="primary" />}
      </View>

      <ThemedText type="title" style={styles.clock}>
        {formatTimerClock(totalSecs)}
      </ThemedText>

      <View style={styles.sidesRow}>
        {(['left', 'right'] as BreastSide[]).map((side) => {
          const isCurrent = activeTimer?.activeSide === side;
          const isTiming = isCurrent && !!activeTimer?.isRunning;
          const secs = side === 'left' ? leftSecs : rightSecs;
          const isRecommended = !activeTimer && recommendedSide === side;

          return (
            <Pressable
              key={side}
              accessibilityRole="button"
              accessibilityLabel={`${side === 'left' ? 'Left' : 'Right'} side timer`}
              onPress={() => handleSidePress(side)}
              style={({ pressed }) => [
                styles.sideBtn,
                {
                  backgroundColor: isTiming ? theme.primary : theme.surface,
                  borderColor: isCurrent || isRecommended ? theme.primary : theme.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}>
              <View style={styles.sideTop}>
                <AppIcon
                  name={isTiming ? 'pause' : 'play'}
                  size={16}
                  color={isTiming ? theme.onTint : theme.primaryText}
                />
                <ThemedText
                  type="smallBold"
                  style={{ color: isTiming ? theme.onTint : theme.text }}>
                  {side === 'left' ? 'Left' : 'Right'}
                </ThemedText>
              </View>
              <ThemedText
                type="headline"
                style={{
                  color: isTiming ? theme.onTint : theme.text,
                  fontVariant: ['tabular-nums'],
                }}>
                {formatTimerClock(secs)}
              </ThemedText>
              {isRecommended ? (
                <ThemedText type="caption" style={{ color: theme.primaryText }}>
                  Next suggested
                </ThemedText>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {activeTimer ? (
        <Animated.View entering={FadeInDown.duration(220)} style={styles.extras}>
          {/* Explicit Pause / Resume + Primary Finish & Save */}
          <View style={styles.actions}>
            <Button
              title={activeTimer.isRunning ? 'Pause' : 'Resume'}
              variant="secondary"
              size="sm"
              icon={activeTimer.isRunning ? 'pause' : 'play'}
              onPress={() => {
                tapFeedback();
                if (activeTimer.isRunning) {
                  pauseTimer();
                } else {
                  startOrResumeTimer(activeTimer.activeSide);
                }
              }}
              style={{ flex: 1 }}
            />
            <Button
              title="Finish & Save"
              variant="primary"
              size="sm"
              icon="checkCircle"
              onPress={handleFinish}
              style={{ flex: 1.6 }}
            />
          </View>

          {/* Collapsible 1-Tap Comfort & Notes Summary Row */}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showComfort }}
            onPress={() => setShowComfort((v) => !v)}
            style={[styles.comfortSummaryRow, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <ThemedText type="caption" style={{ flex: 1, fontWeight: '600' }} numberOfLines={1}>
              {comfortSummary}
            </ThemedText>
            <ThemedText type="caption" style={{ color: theme.primaryText, fontWeight: '700' }}>
              {showComfort ? 'Done' : 'Edit'}
            </ThemedText>
          </Pressable>

          {showComfort ? (
            <View style={[styles.comfortSection, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.fieldGroup}>
                <ThemedText type="smallBold">Burped?</ThemedText>
                <View style={styles.chipRow}>
                  <Chip label="Yes" selected={burped} onPress={() => setBurped(true)} tone="veg" />
                  <Chip label="Not yet" selected={!burped} onPress={() => setBurped(false)} />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <ThemedText type="smallBold">Spit-up?</ThemedText>
                <View style={styles.chipRow}>
                  <Chip label="None" selected={spitUp === 'none'} onPress={() => setSpitUp('none')} tone="veg" />
                  <Chip label="Little" selected={spitUp === 'mild'} onPress={() => setSpitUp('mild')} tone="egg" />
                  <Chip label="Lot" selected={spitUp === 'heavy'} onPress={() => setSpitUp('heavy')} tone="nonVeg" />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <ThemedText type="smallBold">Mood</ThemedText>
                <View style={styles.chipRow}>
                  <Chip label="Happy" selected={mood === 'calm'} onPress={() => setMood('calm')} />
                  <Chip label="Sleepy" selected={mood === 'sleepy'} onPress={() => setMood('sleepy')} />
                  <Chip label="Fussy" selected={mood === 'fussy'} onPress={() => setMood('fussy')} tone="egg" />
                </View>
              </View>

              <ClearableInput
                value={note}
                onChangeText={setNote}
                surfaceTone="subtle"
                placeholder="Optional note (latch comfort, gas, sleepy)"
              />
            </View>
          ) : null}

          {/* Discard moved away from primary Save */}
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={handleDiscard}
            style={styles.discardLink}>
            <AppIcon name="trash" size={14} color={theme.dangerText} />
            <ThemedText type="caption" style={{ color: theme.dangerText, fontWeight: '600' }}>
              Discard session
            </ThemedText>
          </Pressable>
        </Animated.View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: Spacing.three },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: Spacing.two },
  headerLeft: { flex: 1, gap: 2 },
  clock: {
    textAlign: 'center',
    fontSize: 44,
    lineHeight: 48,
    letterSpacing: -1,
    fontVariant: ['tabular-nums'],
  },
  sidesRow: { flexDirection: 'row', gap: Spacing.three },
  sideBtn: {
    flex: 1,
    borderRadius: Radius.xl,
    borderCurve: 'continuous',
    borderWidth: 2,
    paddingVertical: Spacing.four,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    gap: 6,
    minHeight: 102,
    justifyContent: 'center',
  },
  sideTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  extras: { gap: Spacing.two + 2 },
  comfortSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
    minHeight: 42,
  },
  comfortSection: {
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  fieldGroup: { gap: 6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  actions: { flexDirection: 'row', gap: Spacing.two },
  discardLink: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
  },
});
