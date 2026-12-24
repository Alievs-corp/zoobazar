import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { ArrowRight } from 'iconsax-react-nativejs';
import { colors, radius, size, spacing } from '../theme';
import { PressableScale } from './motion';
import { Label, BodyStrong } from './text';

export type ButtonVariant = 'ink' | 'orange' | 'outline' | 'white';

const BACKGROUND: Readonly<Record<ButtonVariant, string>> = {
  ink: colors.ink,
  orange: colors.orange500,
  outline: colors.white,
  white: colors.white,
};

const FOREGROUND: Readonly<Record<ButtonVariant, string>> = {
  ink: colors.white,
  orange: colors.white,
  outline: colors.ink,
  white: colors.ink,
};

export interface PillButtonProps {
  readonly label: string;
  readonly onPress: () => void;
  readonly variant?: ButtonVariant;
  readonly arrow?: boolean;
  readonly busy?: boolean;
  readonly disabled?: boolean;
  readonly haptic?: boolean;
  readonly animated?: boolean;
  readonly style?: StyleProp<ViewStyle>;
}

export function PillButton({
  label,
  onPress,
  variant = 'ink',
  arrow = false,
  busy = false,
  disabled = false,
  haptic = true,
  animated = true,
  style,
}: PillButtonProps) {
  const foreground = FOREGROUND[variant];
  const body = (
    <>
      {busy ? (
        <ActivityIndicator color={foreground} />
      ) : (
        <BodyStrong style={{ color: foreground }} numberOfLines={1}>
          {label}
        </BodyStrong>
      )}
      {arrow && !busy ? <ArrowRight size={size.iconMd} color={foreground} variant="Linear" /> : null}
    </>
  );
  const surface = [
    styles.pill,
    { backgroundColor: BACKGROUND[variant] },
    variant === 'outline' ? styles.outline : null,
    disabled ? styles.disabled : null,
    style,
  ];
  const common = {
    accessibilityRole: 'button' as const,
    accessibilityLabel: label,
    accessibilityState: { disabled: disabled || busy, busy },
    disabled: disabled || busy,
    onPress,
  };

  if (!animated) {
    return (
      <Pressable {...common}>
        <View collapsable={false} style={surface}>
          {body}
        </View>
      </Pressable>
    );
  }
  return (
    <PressableScale {...common} haptic={haptic} style={surface}>
      {body}
    </PressableScale>
  );
}

export interface ChipProps {
  readonly label: string;
  readonly selected?: boolean;
  readonly onPress?: () => void;
  readonly tone?: 'ink' | 'soft';
  readonly disabled?: boolean;
  readonly accessibilityLabel?: string;
}

export function Chip({ label, selected = false, onPress, tone = 'ink', disabled = false, accessibilityLabel }: ChipProps) {
  const filled = selected;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.chip,
        filled ? styles.chipSelected : tone === 'soft' ? styles.chipSoft : styles.chipIdle,
        disabled ? styles.disabled : null,
      ]}
    >
      <Label style={{ color: filled ? colors.white : colors.ink }}>{label}</Label>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 48,
    minWidth: size.touchTarget,
    borderRadius: radius.full,
    paddingHorizontal: spacing[6],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  outline: { borderWidth: 1, borderColor: colors.borderStrong },
  disabled: { opacity: 0.4 },
  chip: {
    height: 32,
    borderRadius: radius.full,
    paddingHorizontal: spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipIdle: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.borderStrong },
  chipSoft: { backgroundColor: colors.surfaceAlt },
  chipSelected: { backgroundColor: colors.ink },
});
