import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PillButton } from '../components/button';
import { EmptyState } from '../components/states';
import { Body, BodyStrong, CardTitle, Title } from '../components/text';
import { TextField } from '../components/text-field';
import { MOCK_ORDERS } from '../content/orders';
import { useT } from '../lib/i18n';
import { formatMoney } from '../lib/money';
import { useCart, useCartTotals } from '../store/cart';
import { lineTotal } from '../store/cart-math';
import { colors, radius, shadow, spacing } from '../theme';

type DeliveryMethod = 'standard' | 'express';
type PaymentMethod = 'card' | 'cash';

const DOT = 20;

function Option({ label, selected, onPress }: { readonly label: string; readonly selected: boolean; readonly onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.option, selected && styles.optionSelected]}
    >
      <View style={[styles.dot, selected && styles.dotSelected]} />
      <BodyStrong>{label}</BodyStrong>
    </Pressable>
  );
}

export default function CheckoutScreen() {
  const t = useT('checkout');
  const tCart = useT('cart');
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const lines = useCart((state) => state.lines);
  const clear = useCart((state) => state.clear);
  const { subtotal } = useCartTotals();
  const [delivery, setDelivery] = useState<DeliveryMethod>('standard');
  const [payment, setPayment] = useState<PaymentMethod>('card');
  const [city, setCity] = useState('');
  const [street, setStreet] = useState('');
  const [building, setBuilding] = useState('');

  const placeOrder = () => {
    const orderId = MOCK_ORDERS[0]?.id ?? '';
    clear();
    router.replace({ pathname: '/orders/[id]', params: { id: orderId, placed: '1' } });
  };

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: t('title') }} />
      {lines.length === 0 ? (
        <EmptyState title={t('empty')} detail="" />
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.group}>
              <Title>{t('address')}</Title>
              <TextField label={t('city')} value={city} onChangeText={setCity} />
              <TextField label={t('street')} value={street} onChangeText={setStreet} />
              <TextField label={t('building')} value={building} onChangeText={setBuilding} />
            </View>
            <View style={styles.group}>
              <Title>{t('deliveryMethod')}</Title>
              <Option label={t('standard')} selected={delivery === 'standard'} onPress={() => setDelivery('standard')} />
              <Option label={t('express')} selected={delivery === 'express'} onPress={() => setDelivery('express')} />
            </View>
            <View style={styles.group}>
              <Title>{t('payment')}</Title>
              <Option label={t('card')} selected={payment === 'card'} onPress={() => setPayment('card')} />
              <Option label={t('cash')} selected={payment === 'cash'} onPress={() => setPayment('cash')} />
            </View>
            <View style={styles.group}>
              <Title>{t('summary')}</Title>
              <View style={styles.summary}>
                {lines.map((line) => (
                  <View key={line.variantId} style={styles.summaryRow}>
                    <Body style={styles.summaryName} numberOfLines={1}>
                      {line.quantity} x {line.name}
                    </Body>
                    <Body>{formatMoney(lineTotal(line))}</Body>
                  </View>
                ))}
                <View style={[styles.summaryRow, styles.totalRow]}>
                  <CardTitle>{tCart('total')}</CardTitle>
                  <CardTitle>{formatMoney(subtotal)}</CardTitle>
                </View>
              </View>
            </View>
          </ScrollView>
          <View style={[styles.bar, { paddingBottom: insets.bottom + spacing[3] }]}>
            <PillButton
              animated={false}
              label={t('pay', { amount: formatMoney(subtotal) })}
              variant="orange"
              onPress={placeOrder}
              style={styles.pay}
            />
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: spacing[4], gap: spacing[8] },
  group: { gap: spacing[3] },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    minHeight: 52,
    paddingHorizontal: spacing[4],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  optionSelected: { borderColor: colors.ink, borderWidth: 2 },
  dot: { width: DOT, height: DOT, borderRadius: radius.full, borderWidth: 2, borderColor: colors.borderStrong },
  dotSelected: { borderColor: colors.ink, backgroundColor: colors.ink },
  summary: { backgroundColor: colors.white, borderRadius: radius.xl, padding: spacing[4], gap: spacing[3], ...shadow.card },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing[3] },
  summaryName: { flex: 1 },
  totalRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing[3] },
  bar: { padding: spacing[4], borderTopWidth: 1, borderTopColor: colors.border },
  pay: { alignSelf: 'stretch' },
});
