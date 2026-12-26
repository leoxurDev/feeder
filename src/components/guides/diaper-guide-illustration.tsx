import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function DiaperGuideIllustration() {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Illustration of a clean diaper, warm water bowl with cotton cloth, and rash barrier cream on a changing mat"
      style={[styles.wrap, { backgroundColor: theme.infoSoft, borderColor: theme.border }]}>
      <Svg width="100%" height={156} viewBox="0 0 320 156">
        <G>
          {/* Soft changing mat */}
          <Rect x="22" y="24" width="276" height="108" rx="22" fill={theme.surface} stroke={theme.border} strokeWidth="2" />
          <Rect x="34" y="36" width="252" height="84" rx="16" fill={theme.backgroundElement} />

          {/* Clean folded diaper */}
          <G transform="translate(52, 50)">
            <Rect x="0" y="0" width="72" height="54" rx="12" fill={theme.surface} stroke={theme.primary} strokeWidth="2" />
            <Path d="M4 22 C24 32, 48 32, 68 22" fill="none" stroke={theme.primary} strokeWidth="2" strokeDasharray="4 3" />
            <Rect x="-4" y="10" width="12" height="8" rx="4" fill={theme.primary} />
            <Rect x="64" y="10" width="12" height="8" rx="4" fill={theme.primary} />
            <Circle cx="36" cy="40" r="4" fill={theme.veg} opacity={0.55} />
          </G>

          {/* Warm water bowl + soft cotton cloth */}
          <G transform="translate(148, 46)">
            <Path d="M4 34 C4 56, 62 56, 62 34 Z" fill={theme.info} opacity={0.85} />
            <Rect x="2" y="28" width="62" height="8" rx="4" fill={theme.surface} stroke={theme.info} strokeWidth="2" />
            <Path d="M18 22 Q24 10 30 22" fill="none" stroke={theme.info} strokeWidth="2" strokeLinecap="round" opacity={0.65} />
            <Path d="M36 20 Q42 8 48 20" fill="none" stroke={theme.info} strokeWidth="2" strokeLinecap="round" opacity={0.65} />
          </G>

          {/* Soothing rash cream tube */}
          <G transform="translate(232, 44)">
            <Rect x="6" y="12" width="32" height="46" rx="8" fill={theme.vegSoft} stroke={theme.veg} strokeWidth="2" />
            <Rect x="14" y="2" width="16" height="10" rx="3" fill={theme.veg} />
            <Path d="M22 27 L25 32 L30 33 L26 37 L27 42 L22 39 L17 42 L18 37 L14 33 L19 32 Z" fill={theme.veg} opacity={0.85} />
          </G>

          {/* Decorative botanical leaves */}
          <Circle cx="46" cy="46" r="4" fill={theme.vegText} opacity={0.65} />
          <Circle cx="274" cy="110" r="5" fill={theme.primaryText} opacity={0.6} />
        </G>
      </Svg>
      <ThemedText type="caption" themeColor="textSecondary" style={styles.caption}>
        Prep within arm’s reach: clean diaper · warm water & soft cotton cloth · soothing rash barrier cream
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
    gap: Spacing.two,
    alignItems: 'center',
  },
  caption: {
    textAlign: 'center',
  },
});
