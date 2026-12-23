import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, shadow, spacing } from '../theme';

export interface CardProps {
  readonly style?: StyleProp<ViewStyle>;
  readonly children: ReactNode;
}

export function Card({ style, children }: CardProps) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[4],
    gap: spacing[2],
    ...shadow.card,
  },
});
