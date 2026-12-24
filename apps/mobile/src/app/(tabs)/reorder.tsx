import { useCallback, useRef } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useOrders, useReorderOrder, useReorderProducts } from '../../api/queries';
import type { OrderSummary, ReorderLine, ReorderProduct } from '../../api/types';
import { PillButton } from '../../components/button';
import { ImageBackdrop } from '../../components/image-backdrop';
import { FadeIn, PressableScale, Skeleton } from '../../components/motion';
import { ReorderResult } from '../../components/reorder-result';
import { EmptyState, ErrorState } from '../../components/states';
import { StatusChip } from '../../components/status-chip';
import { Body, BodyStrong, CardTitle, Label, Meta, Title } from '../../components/text';
import { useT } from '../../lib/i18n';
import { useLocale } from '../../lib/locale';
import { formatDate } from '../../lib/dates';
import { formatMoney } from '../../lib/money';
import { hasNewPrice, isPastOrder } from '../../lib/reorder';
import { useSignedIn } from '../../lib/session';
import { useRefillCart } from '../../store/reorder';
import { colors, radius, shadow, spacing } from '../../theme';

const THUMB = 64;
const SKELETON_ROWS = 4;
const RECENT_ORDERS = 5;

type Refill = (lines: readonly ReorderLine[]) => void;

function ProductRow({ entry, onRefill }: { readonly entry: ReorderProduct; readonly onRefill: Refill }) {
  const t = useT('reorder');
  const locale = useLocale();
  const { item } = entry;
  const available = item.availability === 'AVAILABLE';

  return (
    <View style={styles.row}>
      <ImageBackdrop backdrop={item.backdrop} imageUrl={item.imageUrl} style={styles.thumb} />
      <View style={styles.body}>
        <CardTitle numberOfLines={2}>{item.name}</CardTitle>
        {item.variantName === null ? null : <Meta>{item.variantName}</Meta>}
        <Meta>{t('lastOrdered', { date: formatDate(entry.lastOrderedAt, locale) })}</Meta>
        {item.price === null ? null : <BodyStrong>{formatMoney(item.price)}</BodyStrong>}
        {hasNewPrice(item) ? <Meta>{t('previousPrice', { price: formatMoney(item.previousPrice) })}</Meta> : null}
        {available ? null : <Label tone="danger">{t(`availability.${item.availability}`)}</Label>}
      </View>
      <PillButton label={t('reorder')} disabled={!available} onPress={() => onRefill([item])} style={styles.button} />
    </View>
  );
}

function OrderCard({ order, onRefill }: { readonly order: OrderSummary; readonly onRefill: Refill }) {
  const t = useT('reorder');
  const tOrders = useT('orders');
  const locale = useLocale();
  const router = useRouter();
  const reorder = useReorderOrder(order.id);
  const number = tOrders('number', { number: order.number });

  return (
    <View style={styles.card}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${number}, ${tOrders(`status.${order.status}`)}`}
        onPress={() => router.push({ pathname: '/orders/[id]', params: { id: order.id } })}
        style={styles.cardBody}
      >
        <View style={styles.cardHead}>
          <CardTitle style={styles.number}>{number}</CardTitle>
          <StatusChip status={order.status} />
        </View>
        <Meta>{tOrders('placed', { date: formatDate(order.createdAt, locale) })}</Meta>
        <View style={styles.cardHead}>
          <Body tone="muted">{`${tOrders('items')}: ${order.itemCount}`}</Body>
          <CardTitle>{formatMoney(order.total)}</CardTitle>
        </View>
      </PressableScale>
      {reorder.isError ? <Label tone="danger">{t('failed')}</Label> : null}
      <PillButton
        label={t('reorder')}
        variant="outline"
        busy={reorder.isPending}
        onPress={() => reorder.mutate(undefined, { onSuccess: onRefill })}
      />
    </View>
  );
}

function PastOrders({ orders, onRefill }: { readonly orders: readonly OrderSummary[]; readonly onRefill: Refill }) {
  const t = useT('reorder');
  const router = useRouter();
  if (orders.length === 0) return null;
  return (
    <View style={styles.orders}>
      <Title>{t('pastOrders')}</Title>
      {orders.map((order) => (
        <OrderCard key={order.id} order={order} onRefill={onRefill} />
      ))}
      <PillButton label={t('allOrders')} variant="outline" onPress={() => router.push('/orders')} />
    </View>
  );
}

function PurchaseHistory() {
  const t = useT('reorder');
  const list = useRef<FlatList<ReorderProduct>>(null);
  const products = useReorderProducts();
  const history = useOrders();
  const { result, refill } = useRefillCart();
  const refreshProducts = products.refresh;
  const refreshOrders = history.refresh;

  const refresh = useCallback(() => {
    refreshProducts();
    refreshOrders();
  }, [refreshProducts, refreshOrders]);

  useFocusEffect(refresh);

  const refillAndShow = (lines: readonly ReorderLine[]) => {
    refill(lines);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  };

  if (products.isLoading) {
    return (
      <View style={styles.list}>
        {Array.from({ length: SKELETON_ROWS }, (_, index) => (
          <Skeleton key={index} height={THUMB} radius={radius.lg} />
        ))}
      </View>
    );
  }

  if (products.isError) {
    return (
      <ErrorState
        title={t('loadFailed')}
        detail={t('loadFailedDetail')}
        action={<PillButton label={t('retry')} onPress={refresh} />}
      />
    );
  }

  const pastOrders = history.isFallback
    ? []
    : history.orders.filter((order) => isPastOrder(order.status)).slice(0, RECENT_ORDERS);
  const canReorder = products.items.some((entry) => entry.item.availability === 'AVAILABLE');

  return (
    <FlatList
      ref={list}
      style={styles.screen}
      contentContainerStyle={styles.list}
      data={products.items}
      keyExtractor={(entry, index) => entry.item.variantId ?? String(index)}
      refreshControl={
        <RefreshControl
          refreshing={products.isRefreshing}
          tintColor={colors.ink}
          onRefresh={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            refresh();
          }}
        />
      }
      ListHeaderComponent={
        <View style={styles.head}>
          <Title>{t('title')}</Title>
          <Body tone="muted">{t('subtitle')}</Body>
          {result === null ? null : <ReorderResult plan={result} />}
          {canReorder ? (
            <PillButton
              label={t('reorderAll')}
              variant="orange"
              arrow
              onPress={() => refillAndShow(products.items.map((entry) => entry.item))}
            />
          ) : null}
        </View>
      }
      ListEmptyComponent={<EmptyState title={t('empty')} detail={t('emptyDetail')} />}
      ListFooterComponent={<PastOrders orders={pastOrders} onRefill={refillAndShow} />}
      renderItem={({ item }) => (
        <FadeIn>
          <ProductRow entry={item} onRefill={refillAndShow} />
        </FadeIn>
      )}
    />
  );
}

export default function ReorderScreen() {
  const t = useT('reorder');
  const router = useRouter();
  const signedIn = useSignedIn();

  if (!signedIn) {
    return (
      <View style={styles.screen}>
        <EmptyState
          title={t('title')}
          detail={t('signInDetail')}
          action={<PillButton label={t('signIn')} onPress={() => router.push('/sign-in')} />}
        />
      </View>
    );
  }
  return <PurchaseHistory />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  list: { padding: spacing[4], gap: spacing[4] },
  head: { gap: spacing[2], marginBottom: spacing[2] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  thumb: { width: THUMB, height: THUMB, borderRadius: radius.lg },
  body: { flex: 1, gap: spacing[1] },
  button: { height: 40, paddingHorizontal: spacing[4] },
  orders: { gap: spacing[3], marginTop: spacing[4] },
  card: { backgroundColor: colors.white, borderRadius: radius.xl, padding: spacing[4], gap: spacing[3], ...shadow.card },
  cardBody: { gap: spacing[2] },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing[2] },
  number: { flexShrink: 1 },
});
