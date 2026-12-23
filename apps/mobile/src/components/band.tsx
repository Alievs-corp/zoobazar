import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { spacing } from '../theme';

export interface BandProps {
  readonly color: string;
  readonly padded?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}

export function Band({ color, padded = true, style, children }: BandProps) {
  return <View style={[styles.band, { backgroundColor: color }, padded ? styles.padded : null, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  band: { width: '100%', overflow: 'hidden' },
  padded: { paddingVertical: spacing[10], paddingHorizontal: spacing[4] },
});
