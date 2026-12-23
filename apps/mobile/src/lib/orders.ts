import type { OrderStatus, PaymentMethod } from '../api/types';

export type StepState = 'done' | 'current' | 'upcoming';

export interface TimelineStep {
  readonly status: OrderStatus;
  readonly state: StepState;
}

const CARD_FLOW: readonly OrderStatus[] = ['PENDING_PAYMENT', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
const CASH_FLOW: readonly OrderStatus[] = ['PENDING_PAYMENT', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

export function orderFlow(method: PaymentMethod): readonly OrderStatus[] {
  return method === 'CASH_ON_DELIVERY' ? CASH_FLOW : CARD_FLOW;
}

export function canCancel(status: OrderStatus, method: PaymentMethod): boolean {
  if (status === 'PENDING_PAYMENT') return true;
  return status === 'PROCESSING' && method === 'CASH_ON_DELIVERY';
}

export function timeline(status: OrderStatus, method: PaymentMethod): readonly TimelineStep[] {
  const flow = orderFlow(method);
  if (status === 'CANCELLED') {
    return [
      { status: 'PENDING_PAYMENT', state: 'done' },
      { status: 'CANCELLED', state: 'current' },
    ];
  }
  const reached = status === 'COMPLETED' ? flow.length - 1 : flow.indexOf(status);
  return flow.map((step, index) => ({
    status: step,
    state: index < reached ? 'done' : index === reached ? (status === 'COMPLETED' ? 'done' : 'current') : 'upcoming',
  }));
}
