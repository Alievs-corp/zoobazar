import { useQuery } from '@tanstack/react-query';
import { cartSignature } from '../lib/cart-sync';
import { loadQuote } from '../lib/place-order';
import type { CartLine } from '../store/cart-math';
import { apiRequest } from './client';
import { queryKeys } from './queries';
import type { Address, OrderPaymentStatus, OrderStatus, Uuid } from './types';

const PAYMENT_POLL_MS = 3000;

interface PaymentState {
  readonly status: OrderStatus;
  readonly paymentStatus: OrderPaymentStatus;
}

export const checkoutKeys = {
  addresses: ['me', 'addresses'] as const,
  quote: (cart: string, couponCode: string | null) => ['checkout', 'quote', cart, couponCode] as const,
  payment: (orderId: Uuid) => [...queryKeys.order(orderId), 'payment'] as const,
};

export function useAddresses(enabled: boolean) {
  return useQuery({
    queryKey: checkoutKeys.addresses,
    enabled,
    staleTime: 0,
    gcTime: 0,
    queryFn: () => apiRequest<readonly Address[]>('/me/addresses'),
  });
}

export function useCheckoutQuote(lines: readonly CartLine[], couponCode: string | null, enabled: boolean) {
  return useQuery({
    queryKey: checkoutKeys.quote(cartSignature(lines), couponCode),
    enabled: enabled && lines.length > 0,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    queryFn: () => loadQuote(lines, couponCode),
  });
}

export function usePaymentState(orderId: Uuid) {
  return useQuery({
    queryKey: checkoutKeys.payment(orderId),
    staleTime: 0,
    gcTime: 0,
    queryFn: () => apiRequest<PaymentState>(`/orders/${encodeURIComponent(orderId)}`),
    refetchInterval: ({ state }) =>
      state.data === undefined || state.data.paymentStatus === 'UNPAID' ? PAYMENT_POLL_MS : false,
  });
}
