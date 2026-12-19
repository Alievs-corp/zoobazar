import { ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useOrder } from '../../api/queries';
import type { OrderStatus } from '../../api/types';
import { ImageBackdrop } from '../../components/image-backdrop';
import { Celebration, Skeleton } from '../../components/motion';
import { EmptyState } from '../../components/states';
import { StatusChip } from '../../components/status-chip';
import { Body, BodyStrong, CardTitle, Meta, Title } from '../../components/text';
import { ORDER_FLOW } from '../../content/orders';
import { formatDate } from '../../lib/dates';
import { useT } from '../../lib/i18n';
import { useLocale } from '../../lib/locale';
import { formatMoney, multiplyMoney } from '../../lib/money';
import { colors, radius, spacing } from '../../theme';

const THUMB = 56;
const MARKER = 16;

function stageIndex(status: OrderStatus): number {
  const index = ORDER_FLOW.indexOf(status);
  if (index >= 0) return index;
  return status === 'COMPLETED' ? ORDER_FLOW.length - 1 : -1;
}

export default function OrderDetailScreen() {
  const t = useT('orders');
  const locale = useLocale();
  const { id, placed } = useLocalSearchParams<{ id: string; placed?: string }>();
  const { order, isLoading } = useOrder(id ?? '');

  if (isLoading) {
    return (
      <View style={styles.content}>
        <Skeleton height={32} width="60%" />
        <Skeleton height={120} radius={radius.xl} />
        <Skeleton height={200} radius={radius.xl} />
      </View>
    );
  }

  if (order === null) {
    return <EmptyState title={t('empty')} detail={t('emptyDetail')} />;
  }

  const reached = stageIndex(order.status);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: t('number', { number: order.number }) }} />
      {placed === '1' ? (
        <View style={styles.celebration}>
          <Celebration />
          <Title style={styles.centred}>{t('confirmed')}</Title>
          <Body tone="muted" style={styles.centred}>
            {t('confirmedDetail')}
          </Body>
        </View>
      ) : null}
      <View style={styles.head}>
        <StatusChip status={order.status} />
        <Meta>{t('placed', { date: formatDate(order.createdAt, locale) })}</Meta>
      </View>

      <View style={styles.group}>
        <Title>{t('timeline')}</Title>
        {ORDER_FLOW.map((stage, index) => (
          <View key={stage} style={styles.stage}>
            <View style={[styles.marker, index <= reached ? styles.markerDone : null]} />
            <BodyStrong style={index <= reached ? undefined : styles.pending}>{t(`status.${stage}`)}</BodyStrong>
          </View>
        ))}
      </View>

      <View style={styles.group}>
        <Title>{t('items')}</Title>
        {order.items.map((item) => (
              <View key={item.id} style={styles.item}>
                <ImageBackdrop backdrop={item.backdrop} imageUrl={item.imageUrl} style={styles.thumb} />
                <View style={styles.itemBody}>
                  <CardTitle numberOfLines={2}>{item.name}</CardTitle>
                  <Meta>{`${item.variantName} x ${item.quantity}`}</Meta>
                </View>
                <BodyStrong>{formatMoney(multiplyMoney(item.unitPrice, item.quantity))}</BodyStrong>
              </View>
            ))}
        <View style={styles.totalRow}>
          <CardTitle>{t('total')}</CardTitle>
          <CardTitle>{formatMoney(order.total)}</CardTitle>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: spacing[4], gap: spacing[6] },
  celebration: { alignItems: 'center', gap: spacing[3] },
  centred: { textAlign: 'center' },
  head: { gap: spacing[2] },
  group: { gap: spacing[3] },
  stage: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  marker: { width: MARKER, height: MARKER, borderRadius: radius.full, borderWidth: 2, borderColor: colors.borderStrong },
  markerDone: { borderColor: colors.success, backgroundColor: colors.success },
  pending: { color: colors.stone },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  thumb: { width: THUMB, height: THUMB, borderRadius: radius.md },
  itemBody: { flex: 1, gap: spacing[1] },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing[3] },
});
