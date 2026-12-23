import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOrder } from '../api/queries';
import { PillButton } from '../components/button';
import { Celebration, Skeleton } from '../components/motion';
import { Body, BodyStrong, CardTitle, Meta, Title } from '../components/text';
import { hasCelebrated, markCelebrated } from '../lib/celebrations';
import { useT } from '../lib/i18n';
import { formatMoney } from '../lib/money';
import { colors, radius, shadow, spacing } from '../theme';

const SUMMARY_HEIGHT = 88;

export default function OrderConfirmedScreen() {
  const t = useT('orders');
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const { order, isLoading } = useOrder(id);
  const [firstView] = useState(() => id !== '' && !hasCelebrated(id));

  useEffect(() => {
    if (id !== '') markCelebrated(id);
  }, [id]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + spacing[4] }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Celebration firstView={firstView} />
        <View style={styles.copy} accessibilityRole="header" accessibilityLiveRegion="polite">
          <Title style={styles.centred}>{t('confirmed')}</Title>
          <Body tone="muted" style={styles.centred}>
            {t('confirmedDetail')}
          </Body>
        </View>
        {isLoading ? (
          <Skeleton height={SUMMARY_HEIGHT} radius={radius.xl} />
        ) : order === null ? null : (
          <View style={styles.summary}>
            <View style={styles.row}>
              <Meta>{t('orderNumber')}</Meta>
              <BodyStrong>{order.number}</BodyStrong>
            </View>
            <View style={styles.row}>
              <CardTitle>{t('total')}</CardTitle>
              <CardTitle>{formatMoney(order.total)}</CardTitle>
            </View>
          </View>
        )}
      </ScrollView>
      <View style={styles.actions}>
        <PillButton
          label={t('trackOrder')}
          arrow
          disabled={id === ''}
          onPress={() => router.replace({ pathname: '/orders/[id]', params: { id } })}
        />
        <PillButton label={t('continueShopping')} variant="outline" onPress={() => router.dismissTo('/shop')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing[4], gap: spacing[6] },
  copy: { gap: spacing[2] },
  centred: { textAlign: 'center' },
  summary: { backgroundColor: colors.white, borderRadius: radius.xl, padding: spacing[4], gap: spacing[3], ...shadow.card },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actions: { paddingHorizontal: spacing[4], gap: spacing[3] },
});
