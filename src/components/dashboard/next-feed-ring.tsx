import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

export function NextFeedRing({
  minutesSinceLastFeed,
  targetIntervalMins,
  size = 118,
}: {
  minutesSinceLastFeed: number | null;
  targetIntervalMins: number;
  size?: number;
}) {
  const theme = useTheme();
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const progress =
    minutesSinceLastFeed === null
      ? 0
      : Math.min(1, Math.max(0.04, minutesSinceLastFeed / Math.max(1, targetIntervalMins)));
  const dashOffset = circumference * (1 - progress);
  const isDue = minutesSinceLastFeed !== null && minutesSinceLastFeed >= targetIntervalMins;

  let displayValue = '--';
  let displaySub = 'No feed yet';
  if (minutesSinceLastFeed !== null) {
    const minsLeft = targetIntervalMins - minutesSinceLastFeed;
    if (minsLeft > 0) {
      const hrs = Math.floor(minsLeft / 60);
      const mins = minsLeft % 60;
      displayValue = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
      displaySub = 'Due in';
    } else {
      const overdue = Math.abs(minsLeft);
      const hrs = Math.floor(overdue / 60);
      const mins = overdue % 60;
      displayValue = overdue === 0 ? 'Now' : hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
      displaySub = overdue === 0 ? 'Feed time' : 'Overdue';
    }
  }

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Next feed ring: ${displaySub} ${displayValue}`}
      style={[styles.wrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={theme.border}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={isDue ? theme.egg : theme.primary}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          fill="none"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.center}>
        <ThemedText
          type="headline"
          style={[
            styles.value,
            { color: isDue ? theme.eggText : theme.text },
          ]}>
          {displayValue}
        </ThemedText>
        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
          {displaySub}
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  value: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
