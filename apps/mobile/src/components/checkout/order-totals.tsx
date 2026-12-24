import { StyleSheet, View } from 'react-native';
import type { CheckoutQuote } from '../../api/types';
import { useT } from '../../lib/i18n';
import { formatMoney, isPositive } from '../../lib/money';
import { lineTotal, type CartLine } from '../../store/cart-math';
import { colors, radius, shadow, spacing } from '../../theme';
import { Body, CardTitle, Title } from '../text';

function Row({ label, value }: { readonly label: string; readonly value: string }) {
  return (
    <View style={styles.row}>
      <Body style={styles.name} numberOfLines={1}>
        {label}
      </Body>
      <Body>{value}</Body>
    </View>
  );
}

export interface OrderTotalsProps {
  readonly lines: readonly CartLine[];
  readonly quote: CheckoutQuote | null;
}

export function OrderTotals({ lines, quote }: OrderTotalsProps) {
  const t = useT('checkout');
  const tCart = useT('cart');
  return (
    <View style={styles.group}>
      <Title>{t('summary')}</Title>
      <View style={styles.card}>
        {lines.map((line) => (
          <Row key={line.variantId} label={`${line.quantity} x ${line.name}`} value={formatMoney(lineTotal(line))} />
        ))}
        {quote === null ? null : (
          <>
            <View style={styles.divider} />
            <Row label={tCart('subtotal')} value={formatMoney(quote.subtotal)} />
            {isPositive(quote.discount) ? (
              <Row label={tCart('discount')} value={`-${formatMoney(quote.discount)}`} />
            ) : null}
            <Row
              label={tCart('delivery')}
              value={isPositive(quote.deliveryFee) ? formatMoney(quote.deliveryFee) : t('free')}
            />
            <View style={[styles.row, styles.total]}>
              <CardTitle>{tCart('total')}</CardTitle>
              <CardTitle>{formatMoney(quote.total)}</CardTitle>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: spacing[3] },
  card: { backgroundColor: colors.white, borderRadius: radius.xl, padding: spacing[4], gap: spacing[3], ...shadow.card },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing[3] },
  name: { flex: 1 },
  divider: { height: 1, backgroundColor: colors.border },
  total: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing[3] },
});
