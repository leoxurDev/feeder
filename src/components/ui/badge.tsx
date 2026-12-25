import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type BadgeTone = 'neutral' | 'primary' | 'veg' | 'nonVeg' | 'egg' | 'info' | 'danger';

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
    primary: { bg: theme.primarySoft, fg: theme.primary },
    veg: { bg: theme.vegSoft, fg: theme.veg },
    nonVeg: { bg: theme.nonVegSoft, fg: theme.nonVeg },
    egg: { bg: theme.eggSoft, fg: theme.egg },
    info: { bg: theme.infoSoft, fg: theme.info },
    danger: { bg: theme.dangerSoft, fg: theme.danger },
  };
  const colors = palette[tone];

  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <ThemedText type="caption" style={{ color: colors.fg, fontWeight: '600' }} numberOfLines={1}>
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
