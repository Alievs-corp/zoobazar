import type { ReorderLine } from '../api/types';
import type { CartLine } from '../store/cart-math';
import { isPastOrder, planReorder } from './reorder';

function reorderLine(overrides: Partial<ReorderLine> = {}): ReorderLine {
  return {
    variantId: 'v-1',
    productId: 'p-1',
    slug: 'salmon',
    name: 'Salmon',
    variantName: '1 kg',
    imageUrl: null,
    backdrop: 'pink',
    quantity: 2,
    previousPrice: '10.00',
    price: '10.00',
    stock: 50,
    availability: 'AVAILABLE',
    ...overrides,
  };
}

function inCart(quantity: number): CartLine {
  return {
    variantId: 'v-1',
    productId: 'p-1',
    slug: 'salmon',
    name: 'Salmon',
    variantName: '1 kg',
    unitPrice: '10.00',
    quantity,
    backdrop: 'pink',
    imageUrl: null,
  };
}

describe('planReorder', () => {
  it('adds what was ordered at the current price and names the change', () => {
    const plan = planReorder([reorderLine({ price: '12.50' })], []);
    expect(plan.additions).toEqual([{ line: expect.objectContaining({ variantId: 'v-1', unitPrice: '12.50' }), quantity: 2 }]);
    expect(plan.addedCount).toBe(2);
    expect(plan.priceChanges).toEqual([{ name: 'Salmon, 1 kg', from: '10.00', to: '12.50' }]);
  });

  it('does not report a price that is equal in value', () => {
    expect(planReorder([reorderLine({ previousPrice: '10.0' })], []).priceChanges).toEqual([]);
  });

  it('leaves out and names items that cannot be bought', () => {
    const plan = planReorder(
      [
        reorderLine({ availability: 'OUT_OF_STOCK', stock: 0 }),
        reorderLine({ variantId: null, name: 'Old toy', variantName: null, price: null, stock: 0, availability: 'UNAVAILABLE' }),
      ],
      [],
    );
    expect(plan.additions).toEqual([]);
    expect(plan.addedCount).toBe(0);
    expect(plan.unavailable).toEqual(['Salmon, 1 kg', 'Old toy']);
  });

  it('adds only what stock leaves room for beside the cart', () => {
    const plan = planReorder([reorderLine({ quantity: 4, stock: 5 })], [inCart(3)]);
    expect(plan.additions[0]?.quantity).toBe(2);
    expect(plan.limited).toEqual([{ name: 'Salmon, 1 kg', added: 2, wanted: 4 }]);
  });

  it('never goes over the line limit', () => {
    expect(planReorder([reorderLine({ quantity: 5, stock: 100 })], [inCart(18)]).additions[0]?.quantity).toBe(2);
  });

  it('adds nothing and reports no price when the cart already holds everything', () => {
    const plan = planReorder([reorderLine({ price: '12.00', stock: 3 })], [inCart(3)]);
    expect(plan.additions).toEqual([]);
    expect(plan.priceChanges).toEqual([]);
    expect(plan.limited).toEqual([{ name: 'Salmon, 1 kg', added: 0, wanted: 2 }]);
  });

  it('counts the same variant twice in one order against the same stock', () => {
    const plan = planReorder([reorderLine({ stock: 3 }), reorderLine({ stock: 3 })], []);
    expect(plan.addedCount).toBe(3);
  });
});

describe('isPastOrder', () => {
  it('leaves out unpaid, cancelled and unknown orders', () => {
    expect(isPastOrder('DELIVERED')).toBe(true);
    expect(isPastOrder('PROCESSING')).toBe(true);
    expect(isPastOrder('PENDING_PAYMENT')).toBe(false);
    expect(isPastOrder('CANCELLED')).toBe(false);
  });
});
