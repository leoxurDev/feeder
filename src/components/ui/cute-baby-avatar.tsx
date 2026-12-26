import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

export function CuteBabyAvatar({ size = 48 }: { size?: number }) {
  const theme = useTheme();
  // Warm stylized portrait uses fixed illustration tones so skin/hair stay natural in light and dark modes.
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Baby avatar illustration"
      style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <G>
          {/* Soft pastel halo */}
          <Circle cx="32" cy="32" r="31" fill={theme.primarySoft} />
          {/* Tiny ears */}
          <Circle cx="14" cy="34" r="5" fill="#F6D5BE" />
          <Circle cx="50" cy="34" r="5" fill="#F6D5BE" />
          {/* Warm smiling baby face */}
          <Circle cx="32" cy="34" r="19" fill="#F9DCC6" />
          {/* Playful top curl */}
          <Path
            d="M32 15 C30 9, 38 7, 37 14"
            fill="none"
            stroke="#5A4032"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          {/* Rosy cheeks */}
          <Circle cx="22" cy="37" r="3.4" fill="#F29F96" opacity={0.55} />
          <Circle cx="42" cy="37" r="3.4" fill="#F29F96" opacity={0.55} />
          {/* Happy eyes */}
          <Circle cx="25.5" cy="32" r="2.2" fill="#3D2B22" />
          <Circle cx="38.5" cy="32" r="2.2" fill="#3D2B22" />
          {/* Sweet smile */}
          <Path
            d="M27.5 39.5 Q32 44 36.5 39.5"
            fill="none"
            stroke="#3D2B22"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Tiny heart dot accent */}
          <Circle cx="48" cy="16" r="3.2" fill={theme.egg} opacity={0.8} />
        </G>
      </Svg>
    </View>
  );
}
