import type { TextStyle } from 'react-native';
import { fonts, fontSize, lineHeight } from '@zoobazar/design-tokens';

export type TextRole =
  | 'displayXl'
  | 'displayLg'
  | 'display'
  | 'displaySm'
  | 'title'
  | 'cardTitle'
  | 'body'
  | 'bodyStrong'
  | 'label'
  | 'meta'
  | 'tab'
  | 'tabActive'
  | 'script'
  | 'scriptLg';

function leading(size: number, ratio: number): number {
  return Math.round(size * ratio);
}

export const typography: Readonly<Record<TextRole, TextStyle>> = {
  displayXl: {
    fontFamily: fonts.display,
    fontSize: fontSize['5xl'],
    lineHeight: leading(fontSize['5xl'], lineHeight.tight),
    textTransform: 'uppercase',
    letterSpacing: -0.5,
  },
  displayLg: {
    fontFamily: fonts.display,
    fontSize: fontSize['4xl'],
    lineHeight: leading(fontSize['4xl'], lineHeight.tight),
    textTransform: 'uppercase',
    letterSpacing: -0.4,
  },
  display: {
    fontFamily: fonts.display,
    fontSize: fontSize['3xl'],
    lineHeight: leading(fontSize['3xl'], lineHeight.display),
    textTransform: 'uppercase',
    letterSpacing: -0.3,
  },
  displaySm: {
    fontFamily: fonts.display,
    fontSize: fontSize.xl,
    lineHeight: leading(fontSize.xl, lineHeight.display),
    textTransform: 'uppercase',
    letterSpacing: -0.2,
  },
  title: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSize['2xl'],
    lineHeight: leading(fontSize['2xl'], lineHeight.snug),
    letterSpacing: -0.5,
  },
  cardTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: fontSize.lg,
    lineHeight: leading(fontSize.lg, lineHeight.snug),
  },
  body: {
    fontFamily: fonts.body,
    fontSize: fontSize.md,
    lineHeight: leading(fontSize.md, lineHeight.normal),
  },
  bodyStrong: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSize.md,
    lineHeight: leading(fontSize.md, lineHeight.normal),
  },
  label: {
    fontFamily: fonts.bodySemibold,
    fontSize: fontSize.sm,
    lineHeight: leading(fontSize.sm, lineHeight.snug),
  },
  meta: {
    fontFamily: fonts.bodyMedium,
    fontSize: fontSize.xs,
    lineHeight: leading(fontSize.xs, lineHeight.snug),
  },
  tab: {
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
    lineHeight: 14,
  },
  tabActive: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    lineHeight: 14,
  },
  script: {
    fontFamily: fonts.script,
    fontSize: fontSize['2xl'],
    lineHeight: leading(fontSize['2xl'], lineHeight.tight),
  },
  scriptLg: {
    fontFamily: fonts.script,
    fontSize: fontSize['3xl'],
    lineHeight: leading(fontSize['3xl'], lineHeight.tight),
  },
};
