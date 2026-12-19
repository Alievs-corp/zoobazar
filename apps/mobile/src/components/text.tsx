import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';
import { colors, typography, type TextRole } from '../theme';

export type Tone = 'ink' | 'white' | 'muted' | 'orange' | 'yellow' | 'sky' | 'danger' | 'onDarkMuted';

const TONE: Readonly<Record<Tone, string>> = {
  ink: colors.ink,
  white: colors.white,
  muted: colors.stone,
  orange: colors.orange500,
  yellow: colors.yellow400,
  sky: colors.sky500,
  danger: colors.danger,
  onDarkMuted: colors.textOnDarkMuted,
};

export interface TextProps extends NativeTextProps {
  readonly tone?: Tone;
}

function role(textRole: TextRole, defaultTone: Tone) {
  return function RoleText({ tone = defaultTone, style, ...rest }: TextProps) {
    return <NativeText {...rest} style={[typography[textRole], { color: TONE[tone] }, style]} />;
  };
}

export const DisplayXl = role('displayXl', 'ink');
export const DisplayLg = role('displayLg', 'ink');
export const Display = role('display', 'ink');
export const DisplaySm = role('displaySm', 'ink');
export const Title = role('title', 'ink');
export const CardTitle = role('cardTitle', 'ink');
export const Body = role('body', 'ink');
export const BodyStrong = role('bodyStrong', 'ink');
export const Label = role('label', 'ink');
export const Meta = role('meta', 'muted');
export const Script = role('script', 'orange');
export const ScriptLg = role('scriptLg', 'orange');
