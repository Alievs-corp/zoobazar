import { forwardRef, useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts, fontSize, radius, spacing } from '../theme';
import { Label } from './text';

export interface TextFieldProps extends TextInputProps {
  readonly label?: string;
  readonly error?: string | null;
}

export const TextField = forwardRef<TextInput, TextFieldProps>(function TextField(
  { label, error, style, onFocus, onBlur, ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        placeholderTextColor={colors.stone}
        {...rest}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[styles.input, focused && styles.focused, error ? styles.invalid : null, style]}
      />
      {error ? <Label tone="danger">{error}</Label> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: spacing[2] },
  input: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing[4],
    fontFamily: fonts.body,
    fontSize: fontSize.md,
    color: colors.ink,
    backgroundColor: colors.white,
  },
  focused: { borderWidth: 2, borderColor: colors.ink },
  invalid: { borderColor: colors.danger },
});
