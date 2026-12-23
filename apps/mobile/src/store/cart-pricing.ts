import { useRef, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/client';
import type { ServerCart } from '../api/types';
import { CART_SYNC_DEBOUNCE_MS } from '../content/constants';
import { cartSignature, syncServerCart } from '../lib/cart-sync';
import { CouponFlowError, couponProblemFromText, runCouponStage, type CouponProblem } from '../lib/coupon-errors';
import { useSignedIn } from '../lib/session';
import { useDebouncedValue } from '../lib/use-debounced-value';
import type { CartLine } from './cart-math';
import { useCart } from './cart';

export const cartPricingKey = (signature: string, couponCode: string) => ['cart', 'priced', signature, couponCode] as const;

function sameCode(a: string | null, b: string): boolean {
  return a !== null && a.toLowerCase() === b.toLowerCase();
}

async function pricedCart(lines: readonly CartLine[], couponCode: string): Promise<ServerCart> {
  const cart = await runCouponStage('sync', () => syncServerCart(lines));
  if (sameCode(cart.couponCode, couponCode)) return cart;
  return runCouponStage('coupon', () =>
    apiRequest<ServerCart>('/cart/coupon', { method: 'POST', body: { code: couponCode } }),
  );
}

function problemOf(cause: unknown): CouponProblem | null {
  if (cause === null || cause === undefined) return null;
  return cause instanceof CouponFlowError ? cause.problem : 'failed';
}

export interface CartPricing {
  readonly couponCode: string | null;
  readonly priced: ServerCart | null;
  readonly updating: boolean;
  readonly problem: CouponProblem | null;
  readonly busy: boolean;
  readonly apply: (code: string) => void;
  readonly remove: () => void;
  readonly clearProblem: () => void;
}

export function useCartPricing(): CartPricing {
  const queryClient = useQueryClient();
  const signedIn = useSignedIn();
  const lines = useCart((state) => state.lines);
  const couponCode = useCart((state) => state.couponCode);
  const setCoupon = useCart((state) => state.setCoupon);
  const latestLines = useRef(lines);
  latestLines.current = lines;
  const [actionProblem, setActionProblem] = useState<CouponProblem | null>(null);

  const signature = cartSignature(lines);
  const settledSignature = useDebouncedValue(signature, CART_SYNC_DEBOUNCE_MS);
  const enabled = signedIn && couponCode !== null && lines.length > 0;

  const query = useQuery({
    queryKey: cartPricingKey(settledSignature, couponCode ?? ''),
    enabled,
    placeholderData: keepPreviousData,
    retry: false,
    queryFn: () => pricedCart(latestLines.current, couponCode ?? ''),
  });

  const applyMutation = useMutation({
    mutationFn: (code: string) => pricedCart(latestLines.current, code),
    onMutate: () => setActionProblem(null),
    onSuccess: (cart, code) => {
      const applied = cart.couponCode ?? code;
      queryClient.setQueryData(cartPricingKey(cartSignature(latestLines.current), applied), cart);
      setCoupon(applied);
    },
    onError: (cause) => setActionProblem(problemOf(cause)),
  });

  const removeMutation = useMutation({
    mutationFn: async () => {
      if (signedIn) await runCouponStage('coupon', () => apiRequest<ServerCart>('/cart/coupon', { method: 'DELETE' }));
    },
    onMutate: () => setActionProblem(null),
    onSuccess: () => setCoupon(null),
    onError: (cause) => setActionProblem(problemOf(cause)),
  });

  const priced = enabled ? (query.data ?? null) : null;
  const queryProblem = enabled ? problemOf(query.error) : null;
  const serverCouponProblem = priced === null ? null : couponProblemFromText(priced.couponError);

  return {
    couponCode,
    priced,
    updating: enabled && (query.isFetching || settledSignature !== signature),
    problem: actionProblem ?? queryProblem ?? serverCouponProblem,
    busy: applyMutation.isPending || removeMutation.isPending,
    apply: (code) => {
      const clean = code.trim();
      if (clean !== '') applyMutation.mutate(clean);
    },
    remove: () => removeMutation.mutate(),
    clearProblem: () => setActionProblem(null),
  };
}
