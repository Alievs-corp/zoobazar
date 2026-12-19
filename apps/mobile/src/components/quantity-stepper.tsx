import { Pressable, StyleSheet, View } from 'react-native';
import { Add, Minus } from 'iconsax-react-nativejs';
import { useT } from '../lib/i18n';
import { colors, radius, size, spacing, typography } from '../theme';
import { RollNumber } from './motion';
import { BodyStrong } from './text';

export interface QuantityStepperProps {
  readonly value: number;
  readonly onChange: (next: number) => void;
  readonly min?: number;
  readonly max?: number;
  readonly roll?: boolean;
}

export function QuantityStepper({ value, onChange, min = 1, max = 99, roll = false }: QuantityStepperProps) {
  const t = useT('product');
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('decrease')}
        disabled={value <= min}
        onPress={() => onChange(value - 1)}
        style={[styles.button, value <= min && styles.disabled]}
      >
        <Minus size={size.iconMd} color={colors.ink} variant="Linear" />
      </Pressable>
      {roll ? (
        <View style={styles.valueBox}>
          <RollNumber value={value} style={[typography.bodyStrong, styles.rolled]} />
        </View>
      ) : (
        <BodyStrong style={styles.value} accessibilityLiveRegion="polite">
          {String(value)}
        </BodyStrong>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('increase')}
        disabled={value >= max}
        onPress={() => onChange(value + 1)}
        style={[styles.button, value >= max && styles.disabled]}
      >
        <Add size={size.iconMd} color={colors.ink} variant="Linear" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  button: {
    width: size.touchTarget,
    height: size.touchTarget,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.4 },
  value: { minWidth: spacing[8], textAlign: 'center' },
  valueBox: { minWidth: spacing[8], alignItems: 'center' },
  rolled: { color: colors.ink, textAlign: 'center' },
});
