import type { ServerCart, ServerCartItem } from '../api/types';
import type { CartLine } from '../store/cart-math';
import { cartSignature, planCartSync, syncServerCart } from './cart-sync';

function line(variantId: string, quantity: number): CartLine {
  return {
    variantId,
    productId: `p-${variantId}`,
    slug: variantId,
    name: variantId,
    variantName: '1 kg',
    unitPrice: '10.00',
    quantity,
    backdrop: 'pink',
    imageUrl: null,
  };
}

function item(id: string, variantId: string, quantity: number): ServerCartItem {
  return {
    id,
    variantId,
    productId: `p-${variantId}`,
    productName: variantId,
    productSlug: variantId,
    variantName: '1 kg',
    sku: variantId,
    imageUrl: null,
    unitPrice: '10.00',
    quantity,
    lineTotal: '10.00',
    stock: 50,
    available: true,
  };
}

function cart(items: readonly ServerCartItem[], couponCode: string | null = null): ServerCart {
  return {
    id: 'cart-1',
    items,
    itemCount: items.reduce((total, entry) => total + entry.quantity, 0),
    couponCode,
    couponError: null,
    subtotal: '0.00',
    discount: '0.00',
    total: '0.00',
    currency: 'AZN',
  };
}

describe('planCartSync', () => {
  it('does nothing when the carts already match', () => {
    expect(planCartSync([line('a', 2)], [item('i-a', 'a', 2)])).toEqual([]);
  });

  it('adds, updates and removes so the server matches the phone', () => {
    const steps = planCartSync([line('a', 3), line('c', 1)], [item('i-a', 'a', 1), item('i-b', 'b', 4)]);
    expect(steps).toEqual([
      { kind: 'remove', itemId: 'i-b' },
      { kind: 'update', itemId: 'i-a', quantity: 3 },
      { kind: 'add', variantId: 'c', quantity: 1 },
    ]);
  });

  it('empties the server cart when the phone cart is empty', () => {
    expect(planCartSync([], [item('i-a', 'a', 1)])).toEqual([{ kind: 'remove', itemId: 'i-a' }]);
  });

  it('removes a duplicate server line for the same variant', () => {
    expect(planCartSync([line('a', 1)], [item('i-1', 'a', 1), item('i-2', 'a', 5)])).toEqual([
      { kind: 'remove', itemId: 'i-2' },
    ]);
  });
});

describe('cartSignature', () => {
  it('ignores line order and changes with quantity', () => {
    expect(cartSignature([line('a', 1), line('b', 2)])).toBe(cartSignature([line('b', 2), line('a', 1)]));
    expect(cartSignature([line('a', 1)])).not.toBe(cartSignature([line('a', 2)]));
  });
});

describe('syncServerCart', () => {
  const realFetch = global.fetch;

  afterEach(() => {
    global.fetch = realFetch;
  });

  it('adds a line once when two syncs start together', async () => {
    let quantity = 0;
    global.fetch = jest.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      if (init?.method === 'POST') quantity += 2;
      const data = cart(quantity === 0 ? [] : [item('i-a', 'a', quantity)]);
      return new Response(JSON.stringify({ success: true, message: 'ok', data }), { status: 200 });
    }) as typeof fetch;

    await Promise.all([syncServerCart([line('a', 2)]), syncServerCart([line('a', 2)])]);

    expect(quantity).toBe(2);
  });

  it('sends each step in order and returns the last cart', async () => {
    const responses = [
      cart([item('i-a', 'a', 1), item('i-b', 'b', 1)]),
      cart([item('i-a', 'a', 1)]),
      cart([item('i-a', 'a', 2)]),
      cart([item('i-a', 'a', 2), item('i-c', 'c', 1)]),
    ];
    const calls: { url: string; method: string; body: unknown }[] = [];
    global.fetch = jest.fn(async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({
        url: String(url),
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
      });
      const data = responses[calls.length - 1];
      return new Response(JSON.stringify({ success: true, message: 'ok', data }), { status: 200 });
    }) as typeof fetch;

    const result = await syncServerCart([line('a', 2), line('c', 1)]);

    expect(calls.map((call) => `${call.method} ${call.url.replace(/^.*\/cart/, '/cart')}`)).toEqual([
      'GET /cart',
      'DELETE /cart/items/i-b',
      'PATCH /cart/items/i-a',
      'POST /cart/items',
    ]);
    expect(calls[2]?.body).toEqual({ quantity: 2 });
    expect(calls[3]?.body).toEqual({ variantId: 'c', quantity: 1 });
    expect(result.items.map((entry) => entry.variantId)).toEqual(['a', 'c']);
  });
});
