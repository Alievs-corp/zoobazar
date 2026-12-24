import { MOCK_ORDERS, findMockOrder } from './orders';

describe('findMockOrder', () => {
  it('returns the sample order with the given id', () => {
    const sample = MOCK_ORDERS[1];
    expect(findMockOrder(sample?.id ?? '')).toBe(sample);
  });

  it('returns nothing for a real order, so a failed load never shows a different order', () => {
    expect(findMockOrder('3f0c2f0e-6f43-4a9e-9d59-6c1f7f3a1b20')).toBeNull();
  });
});
