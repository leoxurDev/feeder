import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { FeedType } from '@/types/models';

export function TimingDotStrip({
  points,
}: {
  points: { hour: number; type: FeedType }[];
}) {
  const theme = useTheme();
  const width = 320;
  const height = 64;
  const padX = 12;
  const trackW = width - padX * 2;
  const lineY = 34;

  const marks = [0, 6, 12, 18, 24];
  const colorForType = (type: FeedType) =>
    type === 'breast' ? theme.primary : type === 'expressed' ? theme.veg : theme.info;

  // Stack nearby points cleanly so overlapping feeds remain individually visible (TH-17).
  const placed: { cx: number; cy: number; type: FeedType; key: string }[] = [];
  const sorted = [...points].sort((a, b) => a.hour - b.hour);
  for (let idx = 0; idx < sorted.length; idx++) {
    const p = sorted[idx];
    const cx = padX + (Math.min(24, Math.max(0, p.hour)) / 24) * trackW;
    let level = 0;
    for (const prev of placed) {
      if (Math.abs(prev.cx - cx) < 12) {
        level += 1;
      }
    }
    const cy = lineY - Math.min(2, level) * 10;
    placed.push({ cx, cy, type: p.type, key: `${p.hour}_${idx}` });
  }

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Today feeding rhythm with ${points.length} feeds across 24 hours`}
      style={styles.wrap}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        <Line
          x1={padX}
          y1={lineY}
          x2={width - padX}
          y2={lineY}
          stroke={theme.border}
          strokeWidth={4}
          strokeLinecap="round"
        />
        {marks.map((h) => {
          const x = padX + (h / 24) * trackW;
          const txt = h === 0 ? '12a' : h === 6 ? '6a' : h === 12 ? '12p' : h === 18 ? '6p' : '12a';
          return (
            <SvgText
              key={h}
              x={x}
              y={54}
              fontSize="11.5"
              fill={theme.textSecondary}
              textAnchor={h === 0 ? 'start' : h === 24 ? 'end' : 'middle'}>
              {txt}
            </SvgText>
          );
        })}
        {placed.map((p) => (
          <Circle
            key={p.key}
            cx={p.cx}
            cy={p.cy}
            r={6.5}
            fill={colorForType(p.type)}
            stroke={theme.surface}
            strokeWidth={1.5}
          />
        ))}
      </Svg>
      <View style={styles.legend}>
        <LegendItem color={theme.primary} label="Breast" />
        <LegendItem color={theme.veg} label="Expressed" />
        <LegendItem color={theme.info} label="Formula" />
      </View>
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <ThemedText type="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.one,
  },
  legend: {
    flexDirection: 'row',
    gap: Spacing.four,
    alignItems: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
