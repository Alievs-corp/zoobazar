import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '../theme';
import { Body, Meta, Title } from './text';

export function EmptyState({
  title,
  detail,
  action,
}: {
  readonly title: string;
  readonly detail: string;
  readonly action?: ReactNode;
}) {
  return (
    <View style={styles.centre}>
      <Title style={styles.centred}>{title}</Title>
      <Body tone="muted" style={styles.centred}>
        {detail}
      </Body>
      {action}
    </View>
  );
}

export function ErrorState({
  title,
  detail,
  action,
}: {
  readonly title: string;
  readonly detail: string;
  readonly action?: ReactNode;
}) {
  return (
    <View style={styles.centre} accessibilityRole="alert">
      <Title style={styles.centred}>{title}</Title>
      <Body tone="muted" style={styles.centred}>
        {detail}
      </Body>
      {action}
    </View>
  );
}

export function OfflineNotice({ detail }: { readonly detail: string }) {
  return (
    <View style={styles.notice} accessibilityRole="alert">
      <Meta tone="ink">{detail}</Meta>
    </View>
  );
}

const styles = StyleSheet.create({
  centre: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[6],
    gap: spacing[3],
  },
  centred: { textAlign: 'center' },
  notice: {
    alignItems: 'center',
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    backgroundColor: colors.creamDeep,
    borderRadius: radius.md,
  },
});
