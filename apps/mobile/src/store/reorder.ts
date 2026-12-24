import { useState } from 'react';
import * as Haptics from 'expo-haptics';
import type { ReorderLine } from '../api/types';
import { planReorder, type ReorderPlan } from '../lib/reorder';
import { useCart } from './cart';

export function refillCart(lines: readonly ReorderLine[]): ReorderPlan {
  const { lines: cart, add } = useCart.getState();
  const plan = planReorder(lines, cart);
  for (const { line, quantity } of plan.additions) add(line, quantity);
  if (plan.addedCount > 0) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  return plan;
}

export function useRefillCart() {
  const [result, setResult] = useState<ReorderPlan | null>(null);
  return {
    result,
    refill: (lines: readonly ReorderLine[]) => setResult(refillCart(lines)),
    dismiss: () => setResult(null),
  };
}
