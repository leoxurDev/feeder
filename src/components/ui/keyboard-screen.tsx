import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

/**
 * Cross-platform keyboard wrapper tuned for iOS & Android.
 * On Android with softwareKeyboardLayoutMode: "resize", height fallback handles edge cases cleanly.
 */
export function KeyboardScreen({
  children,
  style,
  offset = 0,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle>; offset?: number }>) {
  return (
    <KeyboardAvoidingView
      style={[styles.flex, style]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? offset : 0}>
      {children}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
