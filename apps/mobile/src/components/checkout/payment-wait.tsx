import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePaymentState } from '../../api/checkout-queries';
import type { Uuid } from '../../api/types';
import { useT } from '../../lib/i18n';
import { openLink } from '../../lib/links';
import { spacing } from '../../theme';
import { PillButton } from '../button';
import { EmptyState, ErrorState } from '../states';

export interface PaymentWaitProps {
  readonly orderId: Uuid;
  readonly paymentUrl: string;
  readonly onPaid: () => void;
  readonly onViewOrder: () => void;
  readonly onTryAgain: () => void;
}

export function PaymentWait({ orderId, paymentUrl, onPaid, onViewOrder, onTryAgain }: PaymentWaitProps) {
  const t = useT('checkout');
  const [pageOpen, setPageOpen] = useState(true);
  const { data } = usePaymentState(orderId);
  const paid = data?.paymentStatus === 'PAID';
  const unpaid = data === undefined || data.paymentStatus === 'UNPAID';

  const openPage = useCallback(() => {
    setPageOpen(true);
    openLink(paymentUrl)
      .catch(() => undefined)
      .finally(() => setPageOpen(false));
  }, [paymentUrl]);

  useEffect(() => openPage(), [openPage]);

  useEffect(() => {
    if (paid && !pageOpen) onPaid();
  }, [paid, pageOpen, onPaid]);

  if (!paid && !unpaid) {
    return (
      <ErrorState
        title={t('paymentFailed')}
        detail={t('paymentFailedDetail')}
        action={<PillButton animated={false} label={t('tryAgain')} onPress={onTryAgain} />}
      />
    );
  }

  return (
    <EmptyState
      title={t('waiting')}
      detail={t('waitingDetail')}
      action={
        <View style={styles.actions}>
          <PillButton animated={false} label={t('openPayment')} variant="orange" disabled={pageOpen || paid} onPress={openPage} />
          <PillButton animated={false} label={t('viewOrder')} variant="outline" onPress={onViewOrder} />
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({ actions: { alignSelf: 'stretch', gap: spacing[3] } });
