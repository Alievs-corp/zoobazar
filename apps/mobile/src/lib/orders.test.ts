import type { OrderStatus } from '../api/types';
import { canCancel, orderFlow, timeline } from './orders';

const ALL: readonly OrderStatus[] = [
  'PENDING_PAYMENT',
  'PAID',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'COMPLETED',
  'CANCELLED',
];

describe('canCancel', () => {
  it('allows card orders only before payment', () => {
    expect(ALL.filter((status) => canCancel(status, 'CARD'))).toEqual(['PENDING_PAYMENT']);
  });

  it('allows cash orders before payment and while processing', () => {
    expect(ALL.filter((status) => canCancel(status, 'CASH_ON_DELIVERY'))).toEqual([
      'PENDING_PAYMENT',
      'PROCESSING',
    ]);
  });
});

describe('orderFlow', () => {
  it('skips the paid step for cash on delivery', () => {
    expect(orderFlow('CASH_ON_DELIVERY')).not.toContain('PAID');
    expect(orderFlow('CARD')).toContain('PAID');
  });
});

describe('timeline', () => {
  it('marks earlier steps done, the status current and later steps upcoming', () => {
    expect(timeline('PROCESSING', 'CARD').map((step) => step.state)).toEqual([
      'done',
      'done',
      'current',
      'upcoming',
      'upcoming',
    ]);
  });

  it('marks every step done once completed', () => {
    expect(timeline('COMPLETED', 'CARD').every((step) => step.state === 'done')).toBe(true);
  });

  it('ends a cancelled order on the cancelled step', () => {
    const steps = timeline('CANCELLED', 'CASH_ON_DELIVERY');
    expect(steps.at(-1)).toEqual({ status: 'CANCELLED', state: 'current' });
    expect(steps.some((step) => step.state === 'upcoming')).toBe(false);
  });

  it('follows the cash flow for cash orders', () => {
    expect(timeline('SHIPPED', 'CASH_ON_DELIVERY').map((step) => step.status)).toEqual([
      'PENDING_PAYMENT',
      'PROCESSING',
      'SHIPPED',
      'DELIVERED',
    ]);
  });
});
