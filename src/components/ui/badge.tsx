import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type BadgeTone =
  | 'neutral'
  | 'primary'
  | 'veg'
  | 'nonVeg'
  | 'egg'
  | 'info'
  | 'lavender'
  | 'danger';

export function Badge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: BadgeTone;
}) {
  const theme = useTheme();
  const palette: Record<BadgeTone, { bg: string; fg: string }> = {
    neutral: { bg: theme.backgroundElement, fg: theme.textSecondary },
    primary: { bg: theme.primarySoft, fg: theme.primaryText },
    veg: { bg: theme.vegSoft, fg: theme.vegText },
    nonVeg: { bg: theme.nonVegSoft, fg: theme.nonVegText },
    egg: { bg: theme.eggSoft, fg: theme.eggText },
    info: { bg: theme.infoSoft, fg: theme.infoText },
    lavender: { bg: theme.lavenderSoft, fg: theme.lavenderText },
    danger: { bg: theme.dangerSoft, fg: theme.dangerText },
  };
  const colors = palette[tone];

  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <ThemedText type="caption" style={{ color: colors.fg, fontWeight: '700' }} numberOfLines={1}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.two + 2,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
});
