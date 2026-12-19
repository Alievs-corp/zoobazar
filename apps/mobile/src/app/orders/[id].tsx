import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCancelOrder, useOrder } from '../../api/queries';
import type { OrderDetail } from '../../api/types';
import { PillButton } from '../../components/button';
import { ImageBackdrop } from '../../components/image-backdrop';
import { Celebration, FadeIn, Skeleton } from '../../components/motion';
import { EmptyState } from '../../components/states';
import { StatusChip } from '../../components/status-chip';
import { Body, BodyStrong, CardTitle, Label, Meta, Title } from '../../components/text';
import { formatDate } from '../../lib/dates';
import { useT } from '../../lib/i18n';
import { useLocale } from '../../lib/locale';
import { formatMoney, multiplyMoney } from '../../lib/money';
import { canCancel, timeline, type StepState } from '../../lib/orders';
import { colors, radius, spacing } from '../../theme';

const THUMB = 56;
const MARKER = 16;
const SKELETON_TITLE = 32;
const SKELETON_CARD = 120;
const SKELETON_LIST = 200;

const MARKER_STYLE: Readonly<Record<StepState, object | null>> = {
  done: { borderColor: colors.success, backgroundColor: colors.success },
  current: { borderColor: colors.ink, backgroundColor: colors.ink },
  upcoming: null,
};

function CancelOrder({ order }: { readonly order: OrderDetail }) {
  const t = useT('orders');
  const [confirming, setConfirming] = useState(false);
  const cancel = useCancelOrder(order.id);

  if (!canCancel(order.status, order.paymentMethod)) return null;

  if (!confirming) {
    return <PillButton label={t('cancel')} variant="outline" onPress={() => setConfirming(true)} />;
  }

  return (
    <View style={styles.confirm} accessibilityLiveRegion="polite">
      <BodyStrong>{t('cancelConfirm')}</BodyStrong>
      {cancel.isError ? <Label tone="danger">{t('cancelFailed')}</Label> : null}
      <PillButton
        label={t('cancelYes')}
        busy={cancel.isPending}
        animated={false}
        onPress={() => cancel.mutate(undefined, { onSuccess: () => setConfirming(false) })}
      />
      <PillButton
        label={t('cancelKeep')}
        variant="outline"
        animated={false}
        disabled={cancel.isPending}
        onPress={() => {
          cancel.reset();
          setConfirming(false);
        }}
      />
    </View>
  );
}

export default function OrderDetailScreen() {
  const t = useT('orders');
  const locale = useLocale();
  const { id, placed } = useLocalSearchParams<{ id: string; placed?: string }>();
  const { order, isLoading } = useOrder(id ?? '');

  if (isLoading) {
    return (
      <View style={styles.content}>
        <Skeleton height={SKELETON_TITLE} width="60%" />
        <Skeleton height={SKELETON_CARD} radius={radius.xl} />
        <Skeleton height={SKELETON_LIST} radius={radius.xl} />
      </View>
    );
  }

  if (order === null) {
    return <EmptyState title={t('empty')} detail={t('emptyDetail')} />;
  }

  const steps = timeline(order.status, order.paymentMethod);

  return (
    <FadeIn style={styles.screen}>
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
          <Meta>{t(`paymentMethod.${order.paymentMethod}`)}</Meta>
        </View>

        <View style={styles.group}>
          <Title>{t('timeline')}</Title>
          {steps.map((step) => (
            <View
              key={step.status}
              style={styles.stage}
              accessible
              accessibilityState={{ selected: step.state === 'current' }}
            >
              <View style={[styles.marker, MARKER_STYLE[step.state]]} />
              <BodyStrong style={step.state === 'upcoming' ? styles.pending : undefined}>
                {t(`status.${step.status}`)}
              </BodyStrong>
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

        <CancelOrder order={order} />
      </ScrollView>
    </FadeIn>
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
  pending: { color: colors.stone },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  thumb: { width: THUMB, height: THUMB, borderRadius: radius.md },
  itemBody: { flex: 1, gap: spacing[1] },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing[3] },
  confirm: { gap: spacing[3], padding: spacing[4], borderRadius: radius.xl, backgroundColor: colors.cream },
});
