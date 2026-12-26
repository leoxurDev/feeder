import { DarkTheme, DefaultTheme, type ErrorBoundaryProps, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/constants/theme';
import { AppProvider, useApp } from '@/store/app-context';

void SplashScreen.preventAutoHideAsync().catch(() => {});

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const colors = Colors[scheme];
  return (
    <View style={[errStyles.root, { backgroundColor: colors.background }]}>
      <Text style={[errStyles.title, { color: colors.text }]}>Something went wrong</Text>
      <Text style={[errStyles.msg, { color: colors.textSecondary }]}>
        Your saved baby logs remain safe on this device. Tap below to reload the screen.
      </Text>
      <Text selectable style={[errStyles.detail, { color: colors.textMuted }]}>
        {error?.message || 'Unexpected error'}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Try again"
        onPress={() => void retry()}
        style={[errStyles.btn, { backgroundColor: colors.primary }]}>
        <Text style={[errStyles.btnText, { color: colors.onTint }]}>Try Again</Text>
      </Pressable>
    </View>
  );
}

const errStyles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.six, gap: Spacing.three },
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  msg: { fontSize: 15, lineHeight: 22, textAlign: 'center', maxWidth: 360 },
  detail: { fontSize: 12, textAlign: 'center', maxWidth: 360 },
  btn: { minHeight: 46, paddingHorizontal: Spacing.six, borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center', marginTop: Spacing.two },
  btnText: { fontSize: 15, fontWeight: '700' },
});

export default function RootLayout() {
  return (
    <AppProvider>
      <RootNavigator />
    </AppProvider>
  );
}

function RootNavigator() {
  const { hydrated, effectiveScheme, profile } = useApp();
  const colors = Colors[effectiveScheme];

  useEffect(() => {
    if (hydrated) {
      void SplashScreen.hideAsync();
    }
  }, [hydrated]);

  if (!hydrated) {
    return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  }

  const navTheme = {
    ...(effectiveScheme === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(effectiveScheme === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.background,
      card: colors.tabBar,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    },
  };

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style={effectiveScheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}>
        <Stack.Protected guard={!!profile} redirectTo="onboarding">
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="history" options={{ title: 'Full History' }} />
          <Stack.Screen name="growth" options={{ title: 'Growth Tracker' }} />
          <Stack.Screen name="guide/[topicId]" options={{ title: 'Feeding Guide' }} />
          <Stack.Screen name="meal/[foodId]" options={{ title: 'Nutrition & Recipe' }} />
        </Stack.Protected>
        <Stack.Protected guard={!profile} redirectTo="(tabs)">
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
