import { Platform } from 'react-native';

export const Colors = {
  light: {
    background: '#FFFBF5',
    surface: '#FFFFFF',
    backgroundElement: '#F5EDE3',
    backgroundSelected: '#EBE0D2',
    border: '#EAE0D3',
    text: '#2B2623',
    textSecondary: '#665B53',
    textMuted: '#8B7E74',
    primary: '#C95F43',
    primaryPressed: '#B15037',
    primarySoft: '#FCEBE6',
    veg: '#3E735A',
    vegSoft: '#E6F2EB',
    nonVeg: '#9C485D',
    nonVegSoft: '#F8E6EB',
    egg: '#A86614',
    eggSoft: '#FCF1DE',
    info: '#3A6B94',
    infoSoft: '#E6F0F8',
    danger: '#B93C35',
    dangerSoft: '#FCEAE8',
    onTint: '#FFFFFF',
    tabBar: '#FFFDF9',
  },
  dark: {
    background: '#171412',
    surface: '#221E1B',
    backgroundElement: '#2C2623',
    backgroundSelected: '#3A322D',
    border: '#362F2A',
    text: '#F5EDE3',
    textSecondary: '#B8ABA0',
    textMuted: '#8F8278',
    primary: '#E68A6E',
    primaryPressed: '#D4765A',
    primarySoft: '#3B241E',
    veg: '#7DB89B',
    vegSoft: '#1D3027',
    nonVeg: '#DD8CA0',
    nonVegSoft: '#382027',
    egg: '#EDB35E',
    eggSoft: '#382B19',
    info: '#7EB1DC',
    infoSoft: '#1C2C38',
    danger: '#EC766F',
    dangerSoft: '#3A1E1C',
    onTint: '#171412',
    tabBar: '#1D1916',
  },
} as const;

export type ThemePalette = {
  [K in keyof typeof Colors.light]: string;
};

export type ThemeColor = keyof ThemePalette;

export const Fonts = Platform.select({
  ios: {
    sans: 'Helvetica Neue',
    display: 'Helvetica Neue',
    serif: 'ui-serif',
    rounded: 'Helvetica Neue',
    mono: 'ui-monospace',
  },
  android: {
    sans: 'sans-serif',
    display: 'sans-serif-medium',
    serif: 'serif',
    rounded: 'sans-serif',
    mono: 'monospace',
  },
  web: {
    sans: "'Helvetica Neue', Helvetica, Arial, system-ui, -apple-system, sans-serif",
    display: "'Helvetica Neue', Helvetica, Arial, system-ui, -apple-system, sans-serif",
    serif: 'Georgia, serif',
    rounded: "'Helvetica Neue', Helvetica, Arial, system-ui, -apple-system, sans-serif",
    mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
  default: {
    sans: 'Helvetica Neue',
    display: 'Helvetica Neue',
    serif: 'serif',
    rounded: 'Helvetica Neue',
    mono: 'monospace',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 20,
  six: 24,
  seven: 32,
  eight: 48,
} as const;

export const Radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  full: 9999,
} as const;

export const Shadows = {
  card: '0 2px 12px rgba(43, 38, 35, 0.045)',
  raised: '0 8px 24px rgba(43, 38, 35, 0.09)',
  none: '0 0 0 rgba(0, 0, 0, 0)',
} as const;

export const BottomTabInset = Platform.select({ ios: 24, android: 16, web: 28 }) ?? 16;
export const MaxContentWidth = 760;
