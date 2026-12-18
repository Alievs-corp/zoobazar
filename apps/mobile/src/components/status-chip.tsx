import { StyleSheet, View } from 'react-native';
import type { OrderStatus } from '../api/types';
import { useT } from '../lib/i18n';
import { colors, radius, spacing } from '../theme';
import { Label } from './text';

const BACKGROUND: Readonly<Record<OrderStatus, string>> = {
  PENDING_PAYMENT: colors.yellow400,
  PAID: colors.sky300,
  PROCESSING: colors.sky300,
  SHIPPED: colors.sky500,
  DELIVERED: colors.success,
  COMPLETED: colors.success,
  CANCELLED: colors.mist,
};

const LIGHT_TEXT: readonly OrderStatus[] = ['SHIPPED', 'DELIVERED', 'COMPLETED'];

export function StatusChip({ status }: { readonly status: OrderStatus }) {
  const t = useT('orders.status');
  return (
    <View style={[styles.chip, { backgroundColor: BACKGROUND[status] }]}>
      <Label style={{ color: LIGHT_TEXT.includes(status) ? colors.white : colors.ink }}>{t(status)}</Label>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    height: 28,
    paddingHorizontal: spacing[3],
    borderRadius: radius.full,
    justifyContent: 'center',
  },
});
