import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  style,
  accessibilityLabel,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  title: string;
  onPress?: PressableProps['onPress'];
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'veg';
  size?: 'sm' | 'md' | 'lg';
  icon?: AppIconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const theme = useTheme();

  const bg =
    variant === 'primary'
      ? theme.primary
      : variant === 'veg'
        ? theme.veg
        : variant === 'danger'
          ? theme.dangerSoft
          : variant === 'secondary'
            ? theme.backgroundElement
            : 'transparent';

  const fg =
    variant === 'primary' || variant === 'veg'
      ? theme.onTint
      : variant === 'danger'
        ? theme.dangerText
        : theme.text;

  const padV = size === 'sm' ? Spacing.two : size === 'lg' ? 14 : Spacing.three;
  const padH = size === 'sm' ? Spacing.three : size === 'lg' ? Spacing.five : Spacing.four;
  const minHeight = size === 'sm' ? 38 : size === 'lg' ? 52 : 46;

  return (
    <Pressable
      {...rest}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      hitSlop={size === 'sm' ? 4 : undefined}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bg,
          paddingVertical: padV,
          paddingHorizontal: padH,
          minHeight,
          opacity: disabled ? 0.45 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed && !(disabled || loading) ? 0.96 : 1 }],
          borderColor: variant === 'ghost' ? theme.border : 'transparent',
          borderWidth: variant === 'ghost' ? 1 : 0,
        },
        Platform.OS === 'web' && !(disabled || loading) ? ({ cursor: 'pointer' } as ViewStyle) : null,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <>
          {icon ? <AppIcon name={icon} size={size === 'sm' ? 16 : 18} color={fg} /> : null}
          <ThemedText
            type={size === 'sm' ? 'smallBold' : 'headline'}
            style={{ color: fg, textAlign: 'center' }}
            numberOfLines={1}>
            {title}
          </ThemedText>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.full,
    borderCurve: 'continuous',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
});
