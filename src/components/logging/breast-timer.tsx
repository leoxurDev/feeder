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
import { useApp } from '@/store/app-context';
import type { BabyMood, BreastSide, SpitUpLevel } from '@/types/models';
import { formatTimerClock } from '@/utils/baby-age';

export function BreastTimer({
  recommendedSide,
  onSaved,
}: {
  recommendedSide: BreastSide;
  onSaved?: () => void;
}) {
  const theme = useTheme();
  const {
    activeTimer,
    startOrResumeTimer,
    pauseTimer,
    switchTimerSide,
    discardTimer,
    finishTimerAndSave,
  } = useApp();

  const [, setTick] = useState(0);
  const [burped, setBurped] = useState(true);
  const [spitUp, setSpitUp] = useState<SpitUpLevel>('none');
  const [mood, setMood] = useState<BabyMood>('calm');
  const [note, setNote] = useState('');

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
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleSidePress = (side: BreastSide) => {
    tapFeedback();
    if (!activeTimer) {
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

  const handleFinish = () => {
    tapFeedback();
    const saved = finishTimerAndSave({
      burped,
      spitUp,
      mood,
      note: note.trim() || undefined,
    });
    if (saved) {
      if (Platform.OS === 'ios') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setBurped(true);
      setSpitUp('none');
      setMood('calm');
      setNote('');
      onSaved?.();
    }
  };

  const handleDiscard = () => {
    if (Platform.OS === 'web') {
      discardTimer();
      return;
    }
    Alert.alert('Discard active timer?', 'This nursing session will not be saved.', [
      { text: 'Keep timing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: discardTimer },
    ]);
  };

  return (
    <Card tone="primarySoft" style={styles.card}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <ThemedText type="headline">Live Nursing Timer</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">
            {activeTimer
              ? activeTimer.isRunning
                ? `Timing ${activeTimer.activeSide === 'left' ? 'Left' : 'Right'} side — keeps running if you lock or leave the app`
                : 'Paused — tap Left or Right to resume'
              : `Suggested start: ${recommendedSide === 'left' ? 'Left' : 'Right'} side · Runs in background`}
          </ThemedText>
        </View>
        {activeTimer?.isRunning ? <Badge label="LIVE" tone="primary" /> : null}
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
                  color={isTiming ? theme.onTint : theme.primary}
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
                <ThemedText type="caption" style={{ color: theme.primary }}>
                  Next suggested
                </ThemedText>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      {activeTimer ? (
        <Animated.View entering={FadeInDown.duration(220)} style={styles.extras}>
          <View style={[styles.comfortSection, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.fieldGroup}>
              <ThemedText type="smallBold">Did baby burp?</ThemedText>
              <ThemedText type="caption" themeColor="textMuted">
                Hold baby gently upright over your shoulder for 10–15 min to release swallowed air.
              </ThemedText>
              <View style={styles.chipRow}>
                <Chip label="Yes, burped" selected={burped} onPress={() => setBurped(true)} tone="veg" />
                <Chip label="Not yet" selected={!burped} onPress={() => setBurped(false)} />
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            <View style={styles.fieldGroup}>
              <ThemedText type="smallBold">Any milk spit-up?</ThemedText>
              <ThemedText type="caption" themeColor="textMuted">
                Small gentle dribbles are very normal in young babies.
              </ThemedText>
              <View style={styles.chipRow}>
                <Chip label="None" selected={spitUp === 'none'} onPress={() => setSpitUp('none')} tone="veg" />
                <Chip label="Small dribble" selected={spitUp === 'mild'} onPress={() => setSpitUp('mild')} tone="egg" />
                <Chip label="Large amount" selected={spitUp === 'heavy'} onPress={() => setSpitUp('heavy')} tone="nonVeg" />
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: theme.border }]} />

            <View style={styles.fieldGroup}>
              <ThemedText type="smallBold">How is baby’s mood?</ThemedText>
              <View style={styles.chipRow}>
                <Chip label="Calm & happy" selected={mood === 'calm'} onPress={() => setMood('calm')} />
                <Chip label="Sleepy" selected={mood === 'sleepy'} onPress={() => setMood('sleepy')} />
                <Chip label="Fussy" selected={mood === 'fussy'} onPress={() => setMood('fussy')} tone="egg" />
              </View>
            </View>
          </View>

          <ClearableInput
            value={note}
            onChangeText={setNote}
            surfaceTone="surface"
            placeholder="Optional session note (latch comfort, gas, sleepy)"
          />
          <View style={styles.actions}>
            <Button
              title="Discard"
              variant="danger"
              size="sm"
              icon="trash"
              onPress={handleDiscard}
              style={styles.discardBtn}
            />
            <Button
              title="Finish & Save"
              variant="primary"
              size="sm"
              icon="checkCircle"
              onPress={handleFinish}
              style={styles.saveBtn}
            />
          </View>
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
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1.5,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    gap: 4,
    minHeight: 82,
    justifyContent: 'center',
  },
  sideTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  extras: { gap: Spacing.three },
  comfortSection: {
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  fieldGroup: { gap: 6 },
  divider: { height: 1 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  actions: { flexDirection: 'row', gap: Spacing.two },
  discardBtn: { flex: 1 },
  saveBtn: { flex: 2 },
});
