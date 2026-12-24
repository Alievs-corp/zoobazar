import { useCallback, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { checkoutKeys, useAddresses, useCheckoutQuote } from '../api/checkout-queries';
import { queryKeys } from '../api/queries';
import type { Address, PaymentMethod, Uuid } from '../api/types';
import { PillButton } from '../components/button';
import { AddressStep } from '../components/checkout/address-step';
import { Option } from '../components/checkout/option';
import { OrderTotals } from '../components/checkout/order-totals';
import { PaymentWait } from '../components/checkout/payment-wait';
import { EmptyState, ErrorState } from '../components/states';
import { Label, Title } from '../components/text';
import { EMPTY_ADDRESS, missingAddressFields } from '../lib/address';
import { pendingAttempt } from '../lib/checkout-attempt';
import { useT } from '../lib/i18n';
import { formatMoney, isPositive } from '../lib/money';
import { CheckoutError, nextStep, placeOrder, preparationProblem, quoteProblem, type OrderDraft } from '../lib/place-order';
import { useSignedIn } from '../lib/session';
import { useCart } from '../store/cart';
import type { CartLine } from '../store/cart-math';
import { colors, radius, spacing } from '../theme';

const PLACEHOLDER_HEIGHT = 160;

interface OpenPayment {
  readonly orderId: Uuid;
  readonly paymentUrl: string;
  readonly lines: readonly CartLine[];
  readonly couponCode: string | null;
}

export default function CheckoutScreen() {
  const t = useT('checkout');
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const client = useQueryClient();
  const signedIn = useSignedIn();
  const lines = useCart((state) => state.lines);
  const couponCode = useCart((state) => state.couponCode);
  const clear = useCart((state) => state.clear);
  const restore = useCart((state) => state.restore);
  const [method, setMethod] = useState<PaymentMethod>('CARD');
  const [chosenAddress, setChosenAddress] = useState<Uuid | null | undefined>(undefined);
  const [fields, setFields] = useState(EMPTY_ADDRESS);
  const [showMissing, setShowMissing] = useState(false);
  const [payment, setPayment] = useState<OpenPayment | null>(null);
  const submitting = useRef(false);
  const form = useRef<ScrollView>(null);

  const ordering = signedIn && payment === null;
  const addressQuery = useAddresses(ordering);
  const quoteQuery = useCheckoutQuote(lines, couponCode, ordering);

  const order = useMutation({
    mutationFn: (draft: OrderDraft) =>
      placeOrder(draft, (address) => {
        client.setQueryData<readonly Address[]>(checkoutKeys.addresses, (known = []) => [address, ...known]);
        setChosenAddress(address.id);
      }),
    onSuccess: (result, draft) => {
      const step = nextStep(result);
      void client.invalidateQueries({ queryKey: queryKeys.orders });
      if (step === 'pay' && result.paymentUrl !== null) {
        setPayment({
          orderId: result.orderId,
          paymentUrl: result.paymentUrl,
          lines: draft.lines,
          couponCode: draft.couponCode,
        });
      } else if (step === 'confirmed') {
        router.replace({ pathname: '/order-confirmed', params: { id: result.orderId } });
      } else {
        router.replace({ pathname: '/orders/[id]', params: { id: result.orderId } });
      }
      clear();
    },
    onError: (cause) => {
      if (!(cause instanceof CheckoutError)) return;
      if (cause.problem === 'priceChanged' || cause.problem === 'cartUnavailable' || cause.problem === 'coupon') {
        void quoteQuery.refetch();
      }
      if (cause.problem === 'address') {
        setChosenAddress(undefined);
        void addressQuery.refetch();
      }
    },
    onSettled: () => {
      submitting.current = false;
    },
  });

  const paidOrder = payment?.orderId;
  const showConfirmed = useCallback(() => {
    if (paidOrder !== undefined) router.replace({ pathname: '/order-confirmed', params: { id: paidOrder } });
  }, [paidOrder, router]);

  if (payment !== null) {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ title: t('title') }} />
        <PaymentWait
          orderId={payment.orderId}
          paymentUrl={payment.paymentUrl}
          onPaid={showConfirmed}
          onViewOrder={() => router.replace({ pathname: '/orders/[id]', params: { id: payment.orderId } })}
          onTryAgain={() => {
            restore(payment.lines, payment.couponCode);
            setPayment(null);
          }}
        />
      </View>
    );
  }

  if (lines.length === 0) {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ title: t('title') }} />
        <EmptyState title={t('empty')} detail="" />
      </View>
    );
  }

  if (!signedIn) {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ title: t('title') }} />
        <EmptyState
          title={t('signInTitle')}
          detail={t('signInDetail')}
          action={<PillButton animated={false} label={t('signIn')} onPress={() => router.push('/sign-in')} />}
        />
      </View>
    );
  }

  if (addressQuery.data === undefined) {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ title: t('title') }} />
        {addressQuery.isError ? (
          <ErrorState
            title={t('loadFailed')}
            detail={t(`problem.${preparationProblem(addressQuery.error)}`)}
            action={<PillButton animated={false} label={t('tryAgain')} onPress={() => void addressQuery.refetch()} />}
          />
        ) : (
          <View style={styles.content}>
            <View style={styles.placeholder} />
            <View style={styles.placeholder} />
          </View>
        )}
      </View>
    );
  }

  const addresses = addressQuery.data;
  const attempt = pendingAttempt(lines, couponCode);
  const preferred = addresses.find((address) => address.defaultAddress) ?? addresses[0];
  const addressId = attempt?.addressId ?? (chosenAddress === undefined ? (preferred?.id ?? null) : chosenAddress);
  const shownMethod = attempt?.method ?? method;
  const quote = quoteQuery.data ?? null;
  const missing = addressId === null ? missingAddressFields(fields) : [];
  const locked = order.isPending || attempt !== null;

  const lastProblem = order.error === null ? null : preparationProblem(order.error);
  const orderProblem = lastProblem === 'signIn' ? null : lastProblem;
  const loadProblem = quoteQuery.isError
    ? preparationProblem(quoteQuery.error)
    : quote === null
      ? null
      : quoteProblem(quote);
  const problem = attempt !== null ? (orderProblem ?? 'unconfirmed') : (loadProblem ?? orderProblem);
  const ready = attempt !== null || (quote !== null && loadProblem === null && !quoteQuery.isFetching);
  const mustReload = attempt === null && quoteQuery.isError;

  const submit = () => {
    if (submitting.current) return;
    if (attempt === null && missing.length > 0) {
      setShowMissing(true);
      form.current?.scrollTo({ y: 0, animated: false });
      return;
    }
    submitting.current = true;
    order.mutate({
      lines,
      couponCode,
      method: shownMethod,
      address: addressId === null ? { kind: 'new', fields } : { kind: 'saved', id: addressId },
      shownTotal: quote?.total ?? null,
    });
  };

  const payLabel =
    shownMethod === 'CARD' && quote !== null ? t('pay', { amount: formatMoney(quote.total) }) : t('placeOrder');

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ title: t('title') }} />
      <ScrollView ref={form} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AddressStep
          addresses={addresses}
          selectedId={addressId}
          fields={fields}
          missing={showMissing ? missing : []}
          disabled={locked}
          onSelect={setChosenAddress}
          onChange={setFields}
        />
        <View style={styles.group}>
          <Title>{t('deliveryMethod')}</Title>
          <Option
            label={t('courier')}
            detail={
              quote === null ? undefined : isPositive(quote.deliveryFee) ? formatMoney(quote.deliveryFee) : t('free')
            }
            selected
            onPress={() => undefined}
          />
        </View>
        <View style={styles.group}>
          <Title>{t('payment')}</Title>
          <Option label={t('card')} selected={shownMethod === 'CARD'} disabled={locked} onPress={() => setMethod('CARD')} />
          <Option
            label={t('cash')}
            selected={shownMethod === 'CASH_ON_DELIVERY'}
            disabled={locked}
            onPress={() => setMethod('CASH_ON_DELIVERY')}
          />
        </View>
        <OrderTotals lines={lines} quote={quote} />
      </ScrollView>
      <View style={[styles.bar, { paddingBottom: insets.bottom + spacing[3] }]}>
        {problem === null || order.isPending ? null : (
          <View accessibilityRole="alert">
            <Label tone="danger">{t(`problem.${problem}`)}</Label>
          </View>
        )}
        {mustReload ? (
          <PillButton animated={false} label={t('tryAgain')} busy={quoteQuery.isFetching} onPress={() => void quoteQuery.refetch()} />
        ) : (
          <PillButton
            animated={false}
            label={payLabel}
            variant="orange"
            busy={order.isPending || !(ready || loadProblem !== null)}
            disabled={!ready}
            onPress={submit}
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  content: { padding: spacing[4], gap: spacing[8] },
  group: { gap: spacing[3] },
  placeholder: { height: PLACEHOLDER_HEIGHT, borderRadius: radius.xl, backgroundColor: colors.surfaceAlt },
  bar: { padding: spacing[4], gap: spacing[3], borderTopWidth: 1, borderTopColor: colors.border },
});
