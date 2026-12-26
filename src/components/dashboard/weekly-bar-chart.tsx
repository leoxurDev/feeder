import { StyleSheet, View } from 'react-native';
import Svg, { G, Rect, Text as SvgText } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { DailySeriesPoint } from '@/utils/analytics';

export function WeeklyBarChart({
  data,
  metric,
  unitLabel,
}: {
  data: DailySeriesPoint[];
  metric: 'feedCount' | 'volumeMl' | 'nursingMins' | 'wetDiapers';
  unitLabel: string;
}) {
  const theme = useTheme();
  const width = 320;
  const height = 136;
  const chartBottom = 110;
  const chartTop = 18;
  const maxBarH = chartBottom - chartTop;

  const values = data.map((d) => d[metric]);
  const maxVal = Math.max(1, ...values);
  const slotW = width / Math.max(1, data.length);
  const barW = Math.min(24, Math.max(10, slotW * 0.54));

  const barColor =
    metric === 'volumeMl' || metric === 'wetDiapers'
      ? theme.info
      : metric === 'nursingMins'
        ? theme.veg
        : theme.primary;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${data.length}-day ${unitLabel} bar chart, peak ${maxVal} ${unitLabel}`}
      style={styles.wrap}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {data.map((d, idx) => {
          const val = d[metric];
          const barH = val > 0 ? Math.max(6, (val / maxVal) * maxBarH) : 4;
          const x = idx * slotW + (slotW - barW) / 2;
          const y = chartBottom - barH;
          const isToday = idx === data.length - 1;

          return (
            <ReactFragmentBar
              key={d.dateKey}
              x={x}
              y={y}
              barW={barW}
              barH={barH}
              val={val}
              label={d.label}
              centerX={idx * slotW + slotW / 2}
              chartBottom={chartBottom}
              fill={val > 0 ? (isToday ? barColor : `${barColor}CC`) : theme.border}
              labelColor={isToday ? theme.text : theme.textSecondary}
              valColor={theme.textSecondary}
              showValue={data.length <= 7 && val > 0}
            />
          );
        })}
      </Svg>
      <ThemedText type="caption" themeColor="textMuted" style={styles.hint}>
        Peak: {maxVal} {unitLabel} · Today is highlighted
      </ThemedText>
    </View>
  );
}

function ReactFragmentBar({
  x,
  y,
  barW,
  barH,
  val,
  label,
  centerX,
  chartBottom,
  fill,
  labelColor,
  valColor,
  showValue,
}: {
  x: number;
  y: number;
  barW: number;
  barH: number;
  val: number;
  label: string;
  centerX: number;
  chartBottom: number;
  fill: string;
  labelColor: string;
  valColor: string;
  showValue: boolean;
}) {
  return (
    <G>
      {showValue ? (
        <SvgText
          x={centerX}
          y={Math.max(11, y - 5)}
          fill={valColor}
          fontSize="11.5"
          fontWeight="700"
          textAnchor="middle">
          {Math.round(val)}
        </SvgText>
      ) : null}
      <Rect x={x} y={y} width={barW} height={barH} rx={barW / 2} fill={fill} />
      <SvgText
        x={centerX}
        y={chartBottom + 18}
        fill={labelColor}
        fontSize="11"
        fontWeight="600"
        textAnchor="middle">
        {label}
      </SvgText>
    </G>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: Spacing.one,
  },
  hint: {
    textAlign: 'right',
  },
});
