import { Platform, Pressable, StyleSheet, type ViewStyle } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  tone = 'primary',
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  icon?: AppIconName;
  tone?: 'primary' | 'veg' | 'nonVeg' | 'egg' | 'info' | 'lavender';
}) {
  const theme = useTheme();
  const activeBg =
    tone === 'veg'
      ? theme.veg
      : tone === 'nonVeg'
        ? theme.nonVeg
        : tone === 'egg'
          ? theme.egg
          : tone === 'info'
            ? theme.info
            : tone === 'lavender'
              ? theme.lavender
              : theme.primary;

  const fg = selected
    ? tone === 'egg' && theme.onTint === '#FFFFFF'
      ? '#FFFFFF'
      : theme.onTint
    : theme.textSecondary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? activeBg : theme.backgroundElement,
          borderColor: selected ? activeBg : theme.border,
          opacity: pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
        Platform.OS === 'web' ? ({ cursor: 'pointer' } as ViewStyle) : null,
      ]}>
      {icon ? <AppIcon name={icon} size={15} color={fg} /> : null}
      <ThemedText type="smallBold" style={{ color: fg }} numberOfLines={1}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: Spacing.three + 2,
    paddingVertical: Spacing.two,
    minHeight: 40,
    borderRadius: Radius.full,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
});
