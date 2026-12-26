import { Platform } from 'react-native';

export const Colors = {
  light: {
    background: '#FFF9F2',
    surface: '#FFFFFF',
    backgroundElement: '#F7EFE5',
    backgroundSelected: '#EDE1D3',
    border: '#ECE0D2',
    borderElevated: '#ECE0D2',
    inputBorder: '#C9B9A7',
    text: '#2E2520',
    textSecondary: '#5F5249',
    textMuted: '#6A5D53',
    primary: '#BA492E',
    primaryText: '#B84429',
    primaryPressed: '#A33D25',
    primarySoft: '#FFEDE6',
    veg: '#247F5A',
    vegText: '#1D6E4D',
    vegSoft: '#E5F7EE',
    nonVeg: '#B83D60',
    nonVegText: '#9C2D4D',
    nonVegSoft: '#FDEBF0',
    egg: '#C98216',
    eggText: '#8A5600',
    eggSoft: '#FFF4D6',
    info: '#2F72AB',
    infoText: '#235F92',
    infoSoft: '#E6F3FC',
    lavender: '#6952AC',
    lavenderText: '#58419B',
    lavenderSoft: '#F0ECFB',
    danger: '#B8323A',
    dangerText: '#9F282F',
    dangerSoft: '#FDEBEB',
    onTint: '#FFFFFF',
    tabBar: '#FFFDF9',
    scrim: 'rgba(26, 20, 16, 0.56)',
  },
  dark: {
    background: '#171316',
    surface: '#231D22',
    backgroundElement: '#2E262C',
    backgroundSelected: '#3C3239',
    border: '#3C323A',
    borderElevated: 'rgba(248, 241, 236, 0.12)',
    inputBorder: '#5B4D57',
    text: '#F8F1EC',
    textSecondary: '#C8B9B0',
    textMuted: '#AFA098',
    primary: '#F18E74',
    primaryText: '#F6A58F',
    primaryPressed: '#E17A5F',
    primarySoft: '#3D241E',
    veg: '#6FD0A4',
    vegText: '#8ADBB6',
    vegSoft: '#193127',
    nonVeg: '#EA84A1',
    nonVegText: '#F1A2B8',
    nonVegSoft: '#3A1F28',
    egg: '#F2BE63',
    eggText: '#F6CE82',
    eggSoft: '#3B2D18',
    info: '#7AB9EC',
    infoText: '#97C9F2',
    infoSoft: '#1A2D3B',
    lavender: '#B3A1E8',
    lavenderText: '#C6B7EE',
    lavenderSoft: '#29223B',
    danger: '#F27D82',
    dangerText: '#F69A9E',
    dangerSoft: '#3B1E20',
    onTint: '#171316',
    tabBar: '#1D181C',
    scrim: 'rgba(10, 7, 10, 0.68)',
  },
} as const;

export type ThemePalette = {
  [K in keyof typeof Colors.light]: string;
};

export type ThemeColor = keyof ThemePalette;

export const Fonts = Platform.select({
  ios: {
    sans: 'Helvetica Neue',
    display: 'ui-rounded',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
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
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  card: 24,
  tile: 22,
  sheet: 28,
  input: 16,
  full: 9999,
} as const;

export const Shadows = {
  card: '0 4px 16px rgba(46, 37, 32, 0.055)',
  raised: '0 10px 28px rgba(46, 37, 32, 0.11)',
  none: '0 0 0 rgba(0, 0, 0, 0)',
} as const;

export const BottomTabInset = Platform.select({ ios: 24, android: 16, web: 76 }) ?? 16;
export const MaxContentWidth = 720;
