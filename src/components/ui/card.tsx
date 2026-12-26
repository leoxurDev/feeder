import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Radius, Shadows, Spacing } from '@/constants/theme';
import { useIsDarkMode, useTheme } from '@/hooks/use-theme';

export function Card({
  children,
  style,
  tone = 'surface',
  padded = true,
  elevated = false,
}: PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  tone?:
    | 'surface'
    | 'subtle'
    | 'primarySoft'
    | 'vegSoft'
    | 'dangerSoft'
    | 'infoSoft'
    | 'eggSoft'
    | 'lavenderSoft';
  padded?: boolean;
  elevated?: boolean;
}>) {
  const theme = useTheme();
  const isDark = useIsDarkMode();
  const backgroundColor =
    tone === 'subtle'
      ? theme.backgroundElement
      : tone === 'primarySoft'
        ? theme.primarySoft
        : tone === 'vegSoft'
          ? theme.vegSoft
          : tone === 'dangerSoft'
            ? theme.dangerSoft
            : tone === 'infoSoft'
              ? theme.infoSoft
              : tone === 'eggSoft'
                ? theme.eggSoft
                : tone === 'lavenderSoft'
                  ? theme.lavenderSoft
                  : theme.surface;

  const borderColor =
    tone === 'surface'
      ? isDark && elevated
        ? 'rgba(248, 241, 236, 0.12)'
        : theme.border
      : tone === 'dangerSoft'
        ? theme.danger
        : 'transparent';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor,
          borderColor,
          borderWidth: tone === 'surface' || tone === 'dangerSoft' ? 1 : 0,
          boxShadow: isDark
            ? Shadows.none
            : elevated
              ? Shadows.raised
              : tone === 'surface'
                ? Shadows.card
                : Shadows.none,
        },
        padded ? styles.padded : null,
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg + 2,
    borderCurve: 'continuous',
    gap: Spacing.two,
  },
  padded: {
    padding: Spacing.four + 2,
  },
});
