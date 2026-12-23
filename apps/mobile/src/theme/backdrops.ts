import { colors } from '@zoobazar/design-tokens';

export type BackdropKey = 'pink' | 'sky' | 'orange' | 'cream' | 'purple' | 'yellow' | 'charcoal' | 'ink';

export const backdropColors: Readonly<Record<BackdropKey, string>> = {
  pink: colors.pinkSoft,
  sky: colors.sky300,
  orange: colors.orange500,
  cream: colors.cream,
  purple: colors.purple500,
  yellow: colors.yellow400,
  charcoal: colors.charcoal,
  ink: colors.ink,
};

export const backdropKeys: readonly BackdropKey[] = ['pink', 'sky', 'orange', 'cream', 'purple', 'yellow', 'charcoal', 'ink'];

export function isBackdropKey(value: unknown): value is BackdropKey {
  return typeof value === 'string' && (backdropKeys as readonly string[]).includes(value);
}
