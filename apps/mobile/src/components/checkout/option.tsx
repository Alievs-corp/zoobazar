import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../../theme';
import { BodyStrong, Meta } from '../text';

const DOT = 20;
const MIN_HEIGHT = 52;
const DISABLED_OPACITY = 0.4;

export interface OptionProps {
  readonly label: string;
  readonly detail?: string;
  readonly selected: boolean;
  readonly disabled?: boolean;
  readonly onPress: () => void;
}

export function Option({ label, detail, selected, disabled = false, onPress }: OptionProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={detail === undefined ? label : `${label}, ${detail}`}
      disabled={disabled}
      onPress={onPress}
      style={[styles.option, selected && styles.selected, disabled && !selected && styles.disabled]}
    >
      <View style={[styles.dot, selected && styles.dotSelected]} />
      <View style={styles.copy}>
        <BodyStrong>{label}</BodyStrong>
        {detail === undefined ? null : <Meta>{detail}</Meta>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    minHeight: MIN_HEIGHT,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  selected: { borderColor: colors.ink, borderWidth: 2 },
  disabled: { opacity: DISABLED_OPACITY },
  dot: { width: DOT, height: DOT, borderRadius: radius.full, borderWidth: 2, borderColor: colors.borderStrong },
  dotSelected: { borderColor: colors.ink, backgroundColor: colors.ink },
  copy: { flex: 1, gap: spacing[1] },
});
