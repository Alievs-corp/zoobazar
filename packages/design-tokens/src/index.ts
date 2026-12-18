export const colors = {
  white: '#FFFFFF',
  black: '#000000',

  ink: '#1E1E1E',
  charcoal: '#373737',
  graphite: '#4A4A4A',
  stone: '#717171',
  mist: '#D1CCCB',

  cream: '#FDF0DE',
  creamDeep: '#F6E3C8',
  surface: '#FFFFFF',
  surfaceAlt: '#F7F7F5',
  border: '#E8E3DC',
  borderStrong: '#CFC8BE',

  orange400: '#FF6A2B',
  orange500: '#FF4D06',
  orange600: '#EC3602',
  orange700: '#C42C00',

  pink400: '#FF7FAE',
  pink500: '#F9568F',
  pink600: '#CC4688',
  pinkSoft: '#FBA9C8',

  sky300: '#7DDEFB',
  sky500: '#1E9BE8',
  sky600: '#1480C4',

  purple500: '#7E59AB',
  purple600: '#664690',

  yellow400: '#FFD23F',

  success: '#1F9D55',
  warning: '#F5A623',
  danger: '#D93025',
  info: '#1E9BE8',

  textPrimary: '#1E1E1E',
  textSecondary: '#4A4A4A',
  textTertiary: '#717171',
  textOnOrange: '#FFFFFF',
  textOnDark: '#FFFFFF',
  textOnDarkMuted: 'rgba(255,255,255,0.72)',
  textOnCream: '#1E1E1E',
} as const;

export const fonts = {
  display: 'Anton_400Regular',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemibold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
  script: 'Caveat_700Bold',
} as const;

export const fontFamiliesWeb = {
  display: "'Anton', 'Impact', sans-serif",
  body: "'Inter', system-ui, sans-serif",
  script: "'Caveat', cursive",
} as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  '2xl': 28,
  '3xl': 36,
  '4xl': 48,
  '5xl': 64,
} as const;

export const lineHeight = {
  tight: 1.05,
  display: 1.1,
  snug: 1.25,
  normal: 1.5,
} as const;

export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

export const size = {
  touchTarget: 44,
  tabBarHeight: 64,
  headerHeight: 56,
  announcementHeight: 32,
  iconMd: 24,
  iconLg: 28,
} as const;

export const shadow = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  sheet: {
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -8 },
    elevation: 12,
  },
} as const;

export const duration = {
  instant: 100,
  fast: 180,
  base: 260,
  slow: 420,
} as const;

export const easing = {
  standard: [0.2, 0, 0, 1],
  emphasized: [0.3, 0, 0, 1],
} as const;

export const STAGGER_STEP = 50;

export function staggerDelay(index: number, step: number = STAGGER_STEP, max: number = 300): number {
  return Math.min(Math.max(index, 0) * step, max);
}

export const tabs = ['home', 'menu', 'search', 'shop', 'cart', 'reorder'] as const;

export type TabKey = (typeof tabs)[number];
export type ColorToken = keyof typeof colors;
