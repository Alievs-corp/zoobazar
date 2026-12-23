import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { TruckFast, Trash } from 'iconsax-react-nativejs';
import { PillButton } from '../../components/button';
import { CouponSection } from '../../components/coupon-section';
import { ImageBackdrop } from '../../components/image-backdrop';
import { CollapseItem, ProgressBar } from '../../components/motion';
import { QuantityStepper } from '../../components/quantity-stepper';
import { EmptyState } from '../../components/states';
import { Body, BodyStrong, CardTitle, Label, Meta, Title } from '../../components/text';
import { FREE_DELIVERY_THRESHOLD } from '../../content/constants';
import { useT } from '../../lib/i18n';
import { formatMoney, isPositive, progressToward, remainingFor } from '../../lib/money';
import { lineTotal, type CartLine } from '../../store/cart-math';
import { useCart, useCartTotals } from '../../store/cart';
import { useCartPricing } from '../../store/cart-pricing';
import { colors, radius, shadow, size, spacing } from '../../theme';

const THUMB = 72;

function Line({ line }: { readonly line: CartLine }) {
  const t = useT('cart');
  const setQuantity = useCart((state) => state.setQuantity);
  const remove = useCart((state) => state.remove);
  return (
    <View style={styles.line}>
      <ImageBackdrop backdrop={line.backdrop} imageUrl={line.imageUrl} style={styles.thumb} />
      <View style={styles.lineBody}>
        <CardTitle numberOfLines={2}>{line.name}</CardTitle>
        <Meta>{line.variantName}</Meta>
        <BodyStrong>{formatMoney(lineTotal(line))}</BodyStrong>
        <QuantityStepper value={line.quantity} onChange={(next) => setQuantity(line.variantId, next)} roll />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('remove', { name: line.name })}
        onPress={() => remove(line.variantId)}
        style={styles.remove}
      >
        <Trash size={size.iconMd} color={colors.stone} variant="Linear" />
      </Pressable>
    </View>
  );
}

export default function CartScreen() {
  const t = useT('cart');
  const router = useRouter();
  const lines = useCart((state) => state.lines);
  const { subtotal } = useCartTotals();
  const pricing = useCartPricing();

  if (lines.length === 0) {
    return (
      <View style={styles.screen}>
        <EmptyState
          title={t('empty')}
          detail={t('emptyDetail')}
          action={<PillButton label={t('startShopping')} onPress={() => router.navigate('/shop')} />}
        />
      </View>
    );
  }

  const remaining = remainingFor(FREE_DELIVERY_THRESHOLD, subtotal);
  const reached = remaining === '0.00';
  const priced = pricing.priced;
  const discount = priced !== null && isPositive(priced.discount) ? priced.discount : null;
  const total = priced?.total ?? subtotal;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Title>{t('title')}</Title>
        <View style={styles.progress}>
          <Label>{reached ? t('freeDeliveryReached') : t('freeDeliveryMore', { amount: formatMoney(remaining) })}</Label>
          <ProgressBar ratio={progressToward(FREE_DELIVERY_THRESHOLD, subtotal)} />
        </View>
        {lines.map((line) => (
          <CollapseItem key={line.variantId}>
            <Line line={line} />
          </CollapseItem>
        ))}
        <CollapseItem style={styles.estimate}>
          <TruckFast size={size.iconMd} color={colors.ink} variant="Linear" />
          <Body style={styles.estimateText}>{t('deliveryEstimate')}</Body>
        </CollapseItem>
        <CollapseItem>
          <CouponSection pricing={pricing} />
        </CollapseItem>
        <CollapseItem style={styles.summary}>
          <View style={styles.summaryRow}>
            <Body>{t('subtotal')}</Body>
            <BodyStrong>{formatMoney(priced?.subtotal ?? subtotal)}</BodyStrong>
          </View>
          {discount === null ? null : (
            <View style={styles.summaryRow}>
              <Body>{t('discount')}</Body>
              <BodyStrong>{`-${formatMoney(discount)}`}</BodyStrong>
            </View>
          )}
          <View style={styles.summaryRow}>
            <Body>{t('delivery')}</Body>
            <Body tone="muted">{reached ? t('freeDeliveryReached') : t('deliveryAtCheckout')}</Body>
          </View>
          <View style={[styles.summaryRow, styles.totalRow]}>
            <CardTitle>{t('total')}</CardTitle>
            <CardTitle style={pricing.updating ? styles.updating : undefined}>{formatMoney(total)}</CardTitle>
          </View>
        </CollapseItem>
      </ScrollView>
      <View style={styles.bar}>
        <PillButton label={t('checkout')} arrow onPress={() => router.push('/checkout')} style={styles.checkout} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: spacing[4], gap: spacing[4] },
  progress: { gap: spacing[2] },
  line: { flexDirection: 'row', gap: spacing[3], alignItems: 'flex-start' },
  thumb: { width: THUMB, height: THUMB, borderRadius: radius.lg },
  lineBody: { flex: 1, gap: spacing[1] },
  remove: { width: size.touchTarget, height: size.touchTarget, alignItems: 'center', justifyContent: 'center' },
  summary: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing[4],
    gap: spacing[3],
    ...shadow.card,
  },
  estimate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[4],
    borderRadius: radius.md,
    backgroundColor: colors.cream,
  },
  estimateText: { flex: 1 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing[3] },
  bar: { padding: spacing[4], borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.white },
  checkout: { alignSelf: 'stretch' },
  updating: { opacity: 0.5 },
});
