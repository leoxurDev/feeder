import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Polyline, Text as SvgText } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { GrowthEntry } from '@/types/models';

export function GrowthSparkline({
  entries,
  height = 110,
}: {
  entries: GrowthEntry[];
  height?: number;
}) {
  const theme = useTheme();
  const width = 320;
  const padX = 24;
  const padTop = 22;
  const padBottom = 26;

  if (entries.length === 0) {
    return (
      <ThemedText type="small" themeColor="textMuted">
        No growth measurements yet.
      </ThemedText>
    );
  }

  const weights = entries.map((e) => e.weightKg);
  const minW = Math.min(...weights) - 0.2;
  const maxW = Math.max(...weights) + 0.2;
  const range = Math.max(0.4, maxW - minW);

  const coords = entries.map((e, idx) => {
    const x =
      entries.length === 1
        ? width / 2
        : padX + (idx / (entries.length - 1)) * (width - padX * 2);
    const y = padTop + (1 - (e.weightKg - minW) / range) * (height - padTop - padBottom);
    return { x, y, entry: e };
  });

  const polylinePts = coords.map((c) => `${c.x},${c.y}`).join(' ');

  return (
    <View style={styles.wrap}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {coords.length > 1 ? (
          <Polyline
            points={polylinePts}
            fill="none"
            stroke={theme.veg}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {coords.map((c) => (
          <GrowthDot
            key={c.entry.id}
            x={c.x}
            y={c.y}
            weightLabel={`${c.entry.weightKg.toFixed(2)}`}
            dateLabel={c.entry.date.slice(5)}
            color={theme.veg}
            stroke={theme.surface}
            textColor={theme.textSecondary}
            height={height}
          />
        ))}
      </Svg>
    </View>
  );
}

function GrowthDot({
  x,
  y,
  weightLabel,
  dateLabel,
  color,
  stroke,
  textColor,
  height,
}: {
  x: number;
  y: number;
  weightLabel: string;
  dateLabel: string;
  color: string;
  stroke: string;
  textColor: string;
  height: number;
}) {
  return (
    <G>
      <Circle cx={x} cy={y} r={5.5} fill={color} stroke={stroke} strokeWidth={2} />
      <SvgText x={x} y={Math.max(12, y - 9)} fontSize="9.5" fontWeight="600" fill={textColor} textAnchor="middle">
        {weightLabel} kg
      </SvgText>
      <SvgText x={x} y={height - 6} fontSize="9" fill={textColor} textAnchor="middle">
        {dateLabel}
      </SvgText>
    </G>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
  },
});
