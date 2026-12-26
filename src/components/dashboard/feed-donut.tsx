import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function FeedDonut({
  breast,
  expressed,
  formula,
}: {
  breast: number;
  expressed: number;
  formula: number;
}) {
  const theme = useTheme();
  const total = breast + expressed + formula;
  const size = 96;
  const strokeWidth = 12;
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;

  const segments = [
    { key: 'breast', count: breast, label: 'Breast', color: theme.primary },
    { key: 'expressed', count: expressed, label: 'Expressed', color: theme.veg },
    { key: 'formula', count: formula, label: 'Formula', color: theme.info },
  ];

  let offset = 0;

  return (
    <View style={styles.row}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Feed mix today: ${breast} breast, ${expressed} expressed, ${formula} formula (${total} total)`}
        style={[styles.ringWrap, { width: size, height: size }]}>
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={theme.border}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {total > 0
            ? segments.map((seg) => {
                if (seg.count <= 0) return null;
                const len = (seg.count / total) * circ;
                const currentOffset = offset;
                offset += len;
                return (
                  <Circle
                    key={seg.key}
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    stroke={seg.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${Math.max(2, len - 2)} ${circ - Math.max(2, len - 2)}`}
                    strokeDashoffset={-currentOffset}
                    strokeLinecap="round"
                    fill="none"
                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  />
                );
              })
            : null}
        </Svg>
        <View style={styles.center}>
          <ThemedText type="headline" style={{ fontVariant: ['tabular-nums'] }}>
            {total}
          </ThemedText>
          <ThemedText type="caption" themeColor="textMuted">
            today
          </ThemedText>
        </View>
      </View>

      <View style={styles.legend}>
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.count / total) * 100) : 0;
          return (
            <View key={seg.key} style={styles.legRow}>
              <View style={[styles.dot, { backgroundColor: seg.color }]} />
              <ThemedText type="small" style={styles.legLabel}>
                {seg.label}
              </ThemedText>
              <ThemedText type="smallBold" style={{ fontVariant: ['tabular-nums'] }}>
                {seg.count} ({pct}%)
              </ThemedText>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.four,
  },
  ringWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
  },
  legend: {
    flex: 1,
    gap: Spacing.two,
  },
  legRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legLabel: {
    flex: 1,
  },
});
