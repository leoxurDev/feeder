import { useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { AppIcon, type AppIconName } from '@/components/app-icon';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function ClearableInput({
  value,
  onChangeText,
  leadingIcon,
  containerStyle,
  style,
  showClear = true,
  surfaceTone = 'subtle',
  ...rest
}: TextInputProps & {
  value: string;
  onChangeText: (text: string) => void;
  leadingIcon?: AppIconName;
  containerStyle?: StyleProp<ViewStyle>;
  showClear?: boolean;
  surfaceTone?: 'subtle' | 'surface';
}) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);

  const bg = surfaceTone === 'surface' ? theme.surface : theme.backgroundElement;
  const borderColor = focused ? theme.primary : theme.inputBorder;
  const canClear = showClear && value.length > 0 && rest.editable !== false;

  return (
    <View
      style={[
        styles.wrap,
        {
          backgroundColor: bg,
          borderColor,
          minHeight: rest.multiline ? 84 : 48,
          alignItems: rest.multiline ? 'flex-start' : 'center',
        },
        containerStyle,
      ]}>
      {leadingIcon ? (
        <View style={rest.multiline ? styles.iconTop : undefined}>
          <AppIcon
            name={leadingIcon}
            size={18}
            color={focused ? theme.primary : theme.textMuted}
          />
        </View>
      ) : null}

      <TextInput
        {...rest}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={rest.placeholderTextColor ?? theme.textMuted}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          styles.input,
          { color: theme.text },
          rest.multiline ? styles.multiline : null,
          Platform.OS === 'web' ? ({ outlineStyle: 'none' } as never) : null,
          style,
        ]}
      />

      {canClear ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear input"
          hitSlop={10}
          onPress={() => onChangeText('')}
          style={({ pressed }) => [
            styles.clearBtn,
            rest.multiline ? styles.clearTop : null,
            {
              backgroundColor: theme.backgroundSelected,
              opacity: pressed ? 0.65 : 1,
            },
            Platform.OS === 'web' ? ({ cursor: 'pointer' } as ViewStyle) : null,
          ]}>
          <AppIcon name="close" size={14} color={theme.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    borderWidth: 1.25,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  input: {
    flex: 1,
    fontFamily: Fonts.sans,
    fontSize: 15,
    lineHeight: 20,
    paddingVertical: Platform.OS === 'ios' ? 12 : 10,
    minHeight: 46,
  },
  multiline: {
    textAlignVertical: 'top',
    minHeight: 80,
    paddingTop: 12,
  },
  iconTop: {
    paddingTop: 14,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearTop: {
    marginTop: 12,
  },
});
