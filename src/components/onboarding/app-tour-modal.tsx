import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Radius, Shadows, Spacing } from '@/constants/theme';
import { APP_TOUR_BY_LANG } from '@/data/app-tour';
import { useIsDarkMode, useTheme } from '@/hooks/use-theme';
import { useApp } from '@/store/app-context';

export function AppTourModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const isDark = useIsDarkMode();
  const { settings } = useApp();
  const [stepIdx, setStepIdx] = useState(0);

  const tour = APP_TOUR_BY_LANG[settings.language ?? 'en'] ?? APP_TOUR_BY_LANG.en;
  const total = tour.steps.length;
  const current = tour.steps[stepIdx] ?? tour.steps[0];
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === total - 1;

  useEffect(() => {
    if (visible) {
      setStepIdx(0);
    }
  }, [visible]);

  const toneColors =
    current.tone === 'veg'
      ? { bg: theme.vegSoft, fg: theme.vegText }
      : current.tone === 'info'
        ? { bg: theme.infoSoft, fg: theme.infoText }
        : current.tone === 'egg'
          ? { bg: theme.eggSoft, fg: theme.eggText }
          : { bg: theme.primarySoft, fg: theme.primaryText };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: theme.scrim }]}>
        <Animated.View
          entering={FadeIn.duration(220)}
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              boxShadow: isDark ? Shadows.none : Shadows.raised,
            },
          ]}>
          {/* Top Bar */}
          <View style={styles.topRow}>
            <Badge label={tour.badge} tone={current.tone === 'egg' ? 'egg' : current.tone === 'veg' ? 'veg' : current.tone === 'info' ? 'info' : 'primary'} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={tour.skip}
              hitSlop={10}
              onPress={onClose}
              style={styles.skipBtn}>
              <ThemedText type="smallBold" themeColor="textSecondary">
                {tour.skip}
              </ThemedText>
            </Pressable>
          </View>

          {/* Animated Step Content */}
          <Animated.View
            key={current.id}
            entering={FadeInDown.duration(260).springify().damping(20)}
            style={styles.content}>
            <View style={[styles.iconHalo, { backgroundColor: toneColors.bg }]}>
              <AppIcon name={current.icon} size={36} color={toneColors.fg} />
            </View>

            <ThemedText type="caption" themeColor="textMuted" style={styles.stepLabel}>
              {tour.stepOf(stepIdx + 1, total)}
            </ThemedText>

            <ThemedText type="subtitle" style={styles.centered}>
              {current.title}
            </ThemedText>

            <ThemedText type="default" themeColor="textSecondary" style={[styles.centered, styles.summary]}>
              {current.summary}
            </ThemedText>

            <View style={[styles.highlightBox, { backgroundColor: toneColors.bg }]}>
              <AppIcon name="checkCircle" size={16} color={toneColors.fg} />
              <ThemedText type="caption" style={[styles.highlightText, { color: toneColors.fg }]}>
                {current.highlight}
              </ThemedText>
            </View>
          </Animated.View>

          {/* Progress Dots */}
          <View style={styles.dotsRow}>
            {tour.steps.map((s, idx) => {
              const active = idx === stepIdx;
              return (
                <Pressable
                  key={s.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={tour.stepOf(idx + 1, total)}
                  hitSlop={10}
                  onPress={() => setStepIdx(idx)}
                  style={[
                    styles.dot,
                    {
                      width: active ? 22 : 8,
                      backgroundColor: active ? theme.primary : theme.border,
                    },
                  ]}
                />
              );
            })}
          </View>

          {/* Action Buttons */}
          <View style={styles.btnRow}>
            {!isFirst ? (
              <Button
                title={tour.back}
                variant="secondary"
                icon="chevronLeft"
                onPress={() => setStepIdx((i) => Math.max(0, i - 1))}
                style={styles.backBtn}
              />
            ) : null}
            <Button
              title={isLast ? tour.finish : tour.next}
              icon={isLast ? 'checkCircle' : 'chevronRight'}
              onPress={() => {
                if (isLast) {
                  onClose();
                } else {
                  setStepIdx((i) => Math.min(total - 1, i + 1));
                }
              }}
              style={styles.nextBtn}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: Radius.xl,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: Spacing.five,
    gap: Spacing.four,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skipBtn: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: 'center',
  },
  content: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  iconHalo: {
    width: 78,
    height: 78,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    fontWeight: '700',
  },
  centered: {
    textAlign: 'center',
  },
  summary: {
    lineHeight: 22,
  },
  highlightBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    alignSelf: 'stretch',
    justifyContent: 'center',
  },
  highlightText: {
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    height: 8,
    borderRadius: Radius.full,
  },
  btnRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  backBtn: {
    flex: 1,
  },
  nextBtn: {
    flex: 1.6,
  },
});
