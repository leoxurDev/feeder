import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { MaxContentWidth, Radius, Shadows, Spacing } from '@/constants/theme';
import { useIsDarkMode, useTheme } from '@/hooks/use-theme';

export function ToastBanner({
  message,
  tone = 'success',
  hasTabBar = true,
  actionLabel,
  onAction,
  onDismiss,
}: {
  message: string | null;
  tone?: 'success' | 'info' | 'warning';
  hasTabBar?: boolean;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss?: () => void;
}) {
  const theme = useTheme();
  const isDark = useIsDarkMode();
  const insets = useSafeAreaInsets();
  if (!message) return null;

  const accent =
    tone === 'warning' ? theme.danger : tone === 'info' ? theme.info : theme.veg;
  const textAccent =
    tone === 'warning' ? theme.dangerText : tone === 'info' ? theme.infoText : theme.vegText;
  const softBg =
    tone === 'warning' ? theme.dangerSoft : tone === 'info' ? theme.infoSoft : theme.vegSoft;
  const icon = tone === 'warning' ? 'warning' : tone === 'info' ? 'info' : 'checkCircle';

  const bottomOffset = hasTabBar
    ? Platform.OS === 'web'
      ? 88
      : Math.max(insets.bottom + 68, 84)
    : Math.max(insets.bottom, 12) + 16;

  return (
    <View style={[styles.overlay, { bottom: bottomOffset }]} pointerEvents="box-none">
      <Animated.View
        entering={FadeInDown.duration(180).springify().damping(22)}
        exiting={FadeOutDown.duration(140)}
        style={styles.innerWrap}>
        <Pressable
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          accessibilityHint={onDismiss ? 'Double tap to dismiss' : undefined}
          onPress={onDismiss}
          style={[
            styles.pill,
            {
              backgroundColor: theme.surface,
              borderColor: accent,
              boxShadow: isDark ? Shadows.none : Shadows.raised,
            },
          ]}>
          <View style={[styles.iconWrap, { backgroundColor: softBg }]}>
            <AppIcon name={icon} size={18} color={textAccent} />
          </View>
          <ThemedText type="smallBold" style={{ color: theme.text, flex: 1 }}>
            {message}
          </ThemedText>
          {actionLabel && onAction ? (
            <Pressable
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => {
                onAction();
                onDismiss?.();
              }}
              style={[styles.actionBtn, { backgroundColor: softBg }]}>
              <ThemedText type="caption" style={{ color: textAccent, fontWeight: '800' }}>
                {actionLabel}
              </ThemedText>
            </Pressable>
          ) : null}
          {onDismiss ? <AppIcon name="close" size={16} color={theme.textMuted} /> : null}
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: Spacing.four,
    right: Spacing.four,
    zIndex: 999,
    elevation: 24,
    alignItems: 'center',
  },
  innerWrap: {
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  pill: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 2,
    paddingHorizontal: Spacing.three + 2,
    paddingVertical: Spacing.three,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
    borderWidth: 1.5,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtn: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
});
