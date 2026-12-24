import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useOrders } from '../../api/queries';
import type { OrderSummary } from '../../api/types';
import { FadeIn, PressableScale, Skeleton } from '../../components/motion';
import { EmptyState } from '../../components/states';
import { StatusChip } from '../../components/status-chip';
import { Body, CardTitle, Meta } from '../../components/text';
import { formatDate } from '../../lib/dates';
import { useT } from '../../lib/i18n';
import { useLocale } from '../../lib/locale';
import { formatMoney } from '../../lib/money';
import { colors, radius, shadow, spacing } from '../../theme';

const SKELETON_ROWS = 3;
const SKELETON_HEIGHT = 112;

function Row({ order }: { readonly order: OrderSummary }) {
  const t = useT('orders');
  const locale = useLocale();
  const router = useRouter();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${t('number', { number: order.number })}, ${t(`status.${order.status}`)}`}
      onPress={() => router.push({ pathname: '/orders/[id]', params: { id: order.id } })}
      style={styles.card}
    >
      <View style={styles.cardHead}>
        <CardTitle style={styles.number}>{t('number', { number: order.number })}</CardTitle>
        <StatusChip status={order.status} />
      </View>
      <Meta>{t('placed', { date: formatDate(order.createdAt, locale) })}</Meta>
      <View style={styles.cardHead}>
        <Body tone="muted">{`${t('items')}: ${order.itemCount}`}</Body>
        <CardTitle>{formatMoney(order.total)}</CardTitle>
      </View>
    </PressableScale>
  );
}

export default function OrdersScreen() {
  const t = useT('orders');
  const { orders, isLoading, isRefreshing, refresh } = useOrders();

  const pull = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    refresh();
  };

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: t('title') }} />
      {isLoading ? (
        <View style={styles.list}>
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <Skeleton key={index} height={SKELETON_HEIGHT} radius={radius.xl} />
          ))}
        </View>
      ) : (
        <FadeIn style={styles.screen}>
          <FlatList
            data={orders}
            keyExtractor={(order) => order.id}
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={pull} tintColor={colors.ink} />}
            ListEmptyComponent={<EmptyState title={t('empty')} detail={t('emptyDetail')} />}
            renderItem={({ item }) => <Row order={item} />}
          />
        </FadeIn>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  list: { padding: spacing[4], gap: spacing[3] },
  card: { backgroundColor: colors.white, borderRadius: radius.xl, padding: spacing[4], gap: spacing[2], ...shadow.card },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing[2] },
  number: { flexShrink: 1 },
});
