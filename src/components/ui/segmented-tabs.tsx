import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface SegmentedTabItem<T extends string> {
  id: T;
  label: string;
  icon?: AppIconName;
}

export function SegmentedTabs<T extends string>({
  items,
  selectedId,
  onSelect,
}: {
  items: SegmentedTabItem<T>[];
  selectedId: T;
  onSelect: (id: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.bar, { backgroundColor: theme.backgroundElement }]}>
      {items.map((item) => {
        const active = item.id === selectedId;
        return (
          <Pressable
            key={item.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(item.id)}
            style={({ pressed }) => [
              styles.btn,
              active ? { backgroundColor: theme.surface } : null,
              pressed ? { opacity: 0.85 } : null,
              Platform.OS === 'web' ? ({ cursor: 'pointer' } as ViewStyle) : null,
            ]}>
            {item.icon ? (
              <AppIcon
                name={item.icon}
                size={15}
                color={active ? theme.primaryText : theme.textMuted}
              />
            ) : null}
            <ThemedText
              type="smallBold"
              numberOfLines={1}
              style={{ color: active ? theme.text : theme.textMuted }}>
              {item.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radius.full,
    gap: 4,
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.full,
    minHeight: 42,
  },
});
