import { useCart } from './cart';
import {
  addLine,
  cartTotals,
  removeLine,
  setLineQuantity,
  type NewCartLine,
} from './cart-math';

const SALMON: NewCartLine = {
  variantId: 'v-1',
  productId: 'p-1',
  slug: 'salmon',
  name: 'Salmon',
  variantName: '100 g',
  unitPrice: '6.90',
  backdrop: 'pink',
  imageUrl: null,
};

const BEEF: NewCartLine = {
  variantId: 'v-2',
  productId: 'p-2',
  slug: 'beef',
  name: 'Beef',
  variantName: '1 kg',
  unitPrice: '18.90',
  backdrop: 'sky',
  imageUrl: null,
};

describe('cart math', () => {
  it('starts empty', () => {
    expect(cartTotals([])).toEqual({ count: 0, subtotal: '0.00' });
  });

  it('merges lines of the same variant', () => {
    const lines = addLine(addLine([], SALMON, 1), SALMON, 2);
    expect(lines).toHaveLength(1);
    expect(lines[0]?.quantity).toBe(3);
  });

  it('takes the newest price when the same variant is added again', () => {
    const lines = addLine(addLine([], SALMON, 1), { ...SALMON, unitPrice: '7.50' }, 1);
    expect(lines).toEqual([{ ...SALMON, unitPrice: '7.50', quantity: 2 }]);
  });

  it('totals with exact decimal arithmetic', () => {
    const lines = addLine(addLine([], SALMON, 3), BEEF, 2);
    expect(cartTotals(lines)).toEqual({ count: 5, subtotal: '58.50' });
  });

  it('removes a line when quantity reaches zero', () => {
    const lines = addLine(addLine([], SALMON, 1), BEEF, 1);
    expect(setLineQuantity(lines, 'v-1', 0).map((line) => line.variantId)).toEqual(['v-2']);
    expect(removeLine(lines, 'v-2').map((line) => line.variantId)).toEqual(['v-1']);
  });

  it('never adds fewer than one', () => {
    expect(addLine([], SALMON, 0)[0]?.quantity).toBe(1);
  });
});

describe('cart store', () => {
  beforeEach(() => useCart.getState().clear());

  it('adds, updates and clears lines', () => {
    const { add, setQuantity, clear } = useCart.getState();
    add(SALMON, 2);
    add(BEEF, 1);
    expect(cartTotals(useCart.getState().lines)).toEqual({ count: 3, subtotal: '32.70' });
    setQuantity('v-1', 1);
    expect(cartTotals(useCart.getState().lines)).toEqual({ count: 2, subtotal: '25.80' });
    clear();
    expect(useCart.getState().lines).toHaveLength(0);
  });

  it('keeps the coupon code until the cart is cleared', () => {
    const { add, setCoupon, clear } = useCart.getState();
    add(SALMON, 1);
    setCoupon('PET10');
    expect(useCart.getState().couponCode).toBe('PET10');
    clear();
    expect(useCart.getState().couponCode).toBeNull();
  });
});
