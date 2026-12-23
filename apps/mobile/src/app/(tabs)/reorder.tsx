import { FlatList, StyleSheet, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useReorderProducts } from '../../api/queries';
import type { ReorderProduct } from '../../api/types';
import { PillButton } from '../../components/button';
import { ImageBackdrop } from '../../components/image-backdrop';
import { FadeIn, Skeleton } from '../../components/motion';
import { EmptyState } from '../../components/states';
import { Body, BodyStrong, CardTitle, Meta, Title } from '../../components/text';
import { useT } from '../../lib/i18n';
import { useLocale } from '../../lib/locale';
import { formatDate } from '../../lib/dates';
import { formatMoney } from '../../lib/money';
import { useCart } from '../../store/cart';
import { lineFromSummary } from '../../store/lines';
import { colors, radius, spacing } from '../../theme';

const THUMB = 64;
const SKELETON_ROWS = 4;

function Row({ item }: { readonly item: ReorderProduct }) {
  const t = useT('reorder');
  const locale = useLocale();
  const add = useCart((state) => state.add);
  const { product } = item;

  const reorder = () => {
    add(lineFromSummary(product), 1);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <View style={styles.row}>
      <ImageBackdrop backdrop={product.backdrop} imageUrl={product.imageUrl} style={styles.thumb} />
      <View style={styles.body}>
        <CardTitle numberOfLines={2}>{product.name}</CardTitle>
        <Meta>{t('lastOrdered', { date: formatDate(item.lastOrderedAt, locale) })}</Meta>
        <BodyStrong>{formatMoney(product.price)}</BodyStrong>
      </View>
      <PillButton label={t('reorder')} onPress={reorder} style={styles.button} />
    </View>
  );
}

export default function ReorderScreen() {
  const t = useT('reorder');
  const { items, isLoading } = useReorderProducts();
  const add = useCart((state) => state.add);

  const reorderAll = () => {
    for (const item of items) add(lineFromSummary(item.product), 1);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  if (isLoading) {
    return (
      <View style={styles.list}>
        {Array.from({ length: SKELETON_ROWS }, (_, index) => (
          <Skeleton key={index} height={THUMB} radius={radius.lg} />
        ))}
      </View>
    );
  }

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.list}
      data={items}
      keyExtractor={(item) => item.product.id}
      ListHeaderComponent={
        <View style={styles.head}>
          <Title>{t('title')}</Title>
          <Body tone="muted">{t('subtitle')}</Body>
          {items.length > 0 ? <PillButton label={t('reorderAll')} variant="orange" arrow onPress={reorderAll} /> : null}
        </View>
      }
      ListEmptyComponent={<EmptyState title={t('empty')} detail={t('emptyDetail')} />}
      renderItem={({ item }) => (
        <FadeIn>
          <Row item={item} />
        </FadeIn>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  list: { padding: spacing[4], gap: spacing[4] },
  head: { gap: spacing[2], marginBottom: spacing[2] },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  thumb: { width: THUMB, height: THUMB, borderRadius: radius.lg },
  body: { flex: 1, gap: spacing[1] },
  button: { height: 40, paddingHorizontal: spacing[4] },
});
