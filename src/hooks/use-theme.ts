import { Colors, type ThemePalette } from '@/constants/theme';
import { useApp } from '@/store/app-context';

export function useTheme(): ThemePalette {
  const { effectiveScheme } = useApp();
  return Colors[effectiveScheme];
}

export function useIsDarkMode(): boolean {
  const { effectiveScheme } = useApp();
  return effectiveScheme === 'dark';
}
