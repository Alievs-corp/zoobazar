import type { CartLine } from '../store/cart-math';
import { ATTEMPT_LIFETIME_MS, forgetAttempt, pendingAttempt, startAttempt } from './checkout-attempt';

const LINES: readonly CartLine[] = [
  {
    variantId: 'v-1',
    productId: 'p-1',
    slug: 'salmon',
    name: 'Salmon',
    variantName: '1 kg',
    unitPrice: '10.00',
    quantity: 2,
    backdrop: 'pink',
    imageUrl: null,
  },
];
const NOW = 1_000_000;

describe('checkout attempt', () => {
  beforeEach(() => forgetAttempt());

  it('is found again for the same cart', () => {
    const started = startAttempt(LINES, 'TEN', 'CARD', 'a-1', NOW);
    expect(pendingAttempt(LINES, 'TEN', NOW + 1)).toEqual(started);
    expect(started).toMatchObject({ method: 'CARD', addressId: 'a-1' });
  });

  it('does not belong to a changed cart or coupon', () => {
    startAttempt(LINES, null, 'CARD', 'a-1', NOW);
    expect(pendingAttempt(LINES.map((line) => ({ ...line, quantity: 3 })), null, NOW)).toBeNull();
    expect(pendingAttempt(LINES, 'TEN', NOW)).toBeNull();
  });

  it('expires', () => {
    startAttempt(LINES, null, 'CARD', 'a-1', NOW);
    expect(pendingAttempt(LINES, null, NOW + ATTEMPT_LIFETIME_MS)).toBeNull();
  });
});
