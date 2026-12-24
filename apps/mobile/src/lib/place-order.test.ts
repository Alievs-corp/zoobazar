import type { CheckoutResult, ServerCart } from '../api/types';
import type { CartLine } from '../store/cart-math';
import { pendingAttempt } from './checkout-attempt';
import { deviceStore } from './storage';
import { nextStep, placeOrder, type OrderDraft } from './place-order';

const LINE: CartLine = {
  variantId: 'v-1',
  productId: 'p-1',
  slug: 'salmon',
  name: 'Salmon',
  variantName: '1 kg',
  unitPrice: '10.00',
  quantity: 2,
  backdrop: 'pink',
  imageUrl: null,
};

const DRAFT: OrderDraft = {
  lines: [LINE],
  couponCode: null,
  method: 'CASH_ON_DELIVERY',
  address: { kind: 'saved', id: 'a-1' },
  shownTotal: '23.00',
};

interface Call {
  readonly path: string;
  readonly method: string;
  readonly key: string | undefined;
  readonly body: unknown;
}

type Reply = { readonly status: number; readonly data?: unknown; readonly message?: string } | 'offline';

const calls: Call[] = [];
let checkoutReplies: Reply[] = [];
let quoteTotal = '23.00';
let quoteIssues: readonly string[] = [];
let cart: ServerCart;
const ordersByKey = new Map<string, CheckoutResult>();

function emptyCart(): ServerCart {
  return {
    id: 'cart-1',
    items: [],
    itemCount: 0,
    couponCode: null,
    couponError: null,
    subtotal: '0.00',
    discount: '0.00',
    total: '0.00',
    currency: 'AZN',
  };
}

function orderFor(key: string): CheckoutResult {
  const known = ordersByKey.get(key);
  if (known !== undefined) return known;
  const created: CheckoutResult = {
    orderId: `o-${ordersByKey.size + 1}`,
    orderNumber: 'ZB-1',
    paymentStatus: 'UNPAID',
    method: 'CASH_ON_DELIVERY',
    paymentUrl: null,
    total: '23.00',
  };
  ordersByKey.set(key, created);
  return created;
}

function reply(path: string, method: string, key: string | undefined): Reply {
  if (path === '/checkout/quote') {
    return {
      status: 200,
      data: {
        subtotal: '20.00',
        discount: '0.00',
        deliveryFee: '3.00',
        total: quoteTotal,
        couponCode: null,
        couponError: null,
        itemCount: 2,
        issues: quoteIssues,
      },
    };
  }
  if (path === '/me/addresses' && method === 'POST') return { status: 200, data: { id: 'a-new' } };
  if (path === '/payments/checkout') {
    return checkoutReplies.shift() ?? { status: 200, data: orderFor(key ?? '') };
  }
  return { status: 200, data: cart };
}

function callsTo(path: string): readonly Call[] {
  return calls.filter((call) => call.path === path);
}

const originalFetch = globalThis.fetch;

beforeEach(() => {
  calls.length = 0;
  checkoutReplies = [];
  quoteTotal = '23.00';
  quoteIssues = [];
  cart = emptyCart();
  ordersByKey.clear();
  for (const key of deviceStore.getAllKeys()) deviceStore.remove(key);
  const fakeFetch = async (input: unknown, init?: RequestInit) => {
    const path = String(input).replace('https://api.test.invalid/api/v1', '');
    const headers = (init?.headers ?? {}) as Record<string, string>;
    const method = init?.method ?? 'GET';
    calls.push({
      path,
      method,
      key: headers['Idempotency-Key'],
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    });
    const answer = reply(path, method, headers['Idempotency-Key']);
    if (answer === 'offline') throw new TypeError('Network request failed');
    const ok = answer.status < 400;
    return {
      ok,
      status: answer.status,
      statusText: '',
      json: async () => ({ success: ok, message: answer.message ?? '', data: answer.data ?? null }),
    } as Response;
  };
  globalThis.fetch = fakeFetch as typeof fetch;
});

afterAll(() => {
  globalThis.fetch = originalFetch;
});

describe('placeOrder', () => {
  it('sends one checkout for two taps in the same moment', async () => {
    const [first, second] = await Promise.all([placeOrder(DRAFT), placeOrder(DRAFT)]);
    expect(callsTo('/payments/checkout')).toHaveLength(1);
    expect(second.orderId).toBe(first.orderId);
  });

  it('syncs the cart before it sends the method and address with a key the API accepts', async () => {
    await placeOrder(DRAFT);
    expect(callsTo('/cart/items')[0]?.body).toEqual({ variantId: 'v-1', quantity: 2 });
    const [sent] = callsTo('/payments/checkout');
    expect(sent?.body).toEqual({ method: 'CASH_ON_DELIVERY', addressId: 'a-1' });
    expect(sent?.key?.length).toBeGreaterThanOrEqual(8);
    expect(sent?.key?.length).toBeLessThanOrEqual(64);
  });

  it('repeats the same key when the answer was lost', async () => {
    checkoutReplies = ['offline'];
    await expect(placeOrder(DRAFT)).rejects.toMatchObject({ problem: 'unconfirmed' });
    await placeOrder(DRAFT);
    const [lost, repeated] = callsTo('/payments/checkout');
    expect(repeated?.key).toBe(lost?.key);
  });

  it('does not touch the server cart when it repeats a lost request', async () => {
    checkoutReplies = ['offline'];
    await expect(placeOrder(DRAFT)).rejects.toMatchObject({ problem: 'unconfirmed' });
    calls.length = 0;
    await placeOrder(DRAFT);
    expect(calls.map((call) => call.path)).toEqual(['/payments/checkout']);
  });

  it('uses a new key for the next order', async () => {
    await placeOrder(DRAFT);
    await placeOrder(DRAFT);
    const [first, second] = callsTo('/payments/checkout');
    expect(second?.key).not.toBe(first?.key);
  });

  it('starts over after the API refuses the order', async () => {
    checkoutReplies = [{ status: 409, message: 'SKU-1 is no longer available' }];
    await expect(placeOrder(DRAFT)).rejects.toMatchObject({ problem: 'cartUnavailable' });
    expect(pendingAttempt([LINE], null)).toBeNull();
  });

  it('keeps the key when two requests with it collided', async () => {
    checkoutReplies = [{ status: 409, message: 'Conflicting update' }];
    await expect(placeOrder(DRAFT)).rejects.toMatchObject({ problem: 'unconfirmed' });
    expect(pendingAttempt([LINE], null)).not.toBeNull();
  });

  it('stops before ordering when the total is not the one shown', async () => {
    quoteTotal = '25.00';
    await expect(placeOrder(DRAFT)).rejects.toMatchObject({ problem: 'priceChanged' });
    expect(callsTo('/payments/checkout')).toEqual([]);
  });

  it('stops before ordering when an item is gone', async () => {
    quoteIssues = ['SKU-1 has only 1 left'];
    await expect(placeOrder(DRAFT)).rejects.toMatchObject({ problem: 'cartUnavailable' });
    expect(callsTo('/payments/checkout')).toEqual([]);
  });

  it('names a payment provider that is down', async () => {
    checkoutReplies = [{ status: 503, message: 'Payment provider is unreachable' }];
    await expect(placeOrder({ ...DRAFT, method: 'CARD' })).rejects.toMatchObject({ problem: 'payment' });
  });

  it('saves a new address once and reports it so a retry reuses it', async () => {
    const saved: string[] = [];
    const fields = { city: 'Bakı', district: '', street: 'Nizami', building: '5', apartment: '' };
    await placeOrder({ ...DRAFT, address: { kind: 'new', fields } }, (address) => saved.push(address.id));
    expect(callsTo('/me/addresses')).toHaveLength(1);
    expect(saved).toEqual(['a-new']);
    expect(callsTo('/payments/checkout')[0]?.body).toMatchObject({ addressId: 'a-new' });
  });

  it('removes a coupon the phone no longer has', async () => {
    cart = { ...emptyCart(), couponCode: 'OLD' };
    await placeOrder(DRAFT);
    expect(callsTo('/cart/coupon').map((call) => call.method)).toEqual(['DELETE']);
  });
});

describe('nextStep', () => {
  const base: CheckoutResult = {
    orderId: 'o-1',
    orderNumber: 'ZB-1',
    paymentStatus: 'UNPAID',
    method: 'CARD',
    paymentUrl: 'https://pay.test',
    total: '1.00',
  };

  it('confirms cash and paid orders, opens the payment page, and otherwise shows the order', () => {
    expect(nextStep({ ...base, method: 'CASH_ON_DELIVERY', paymentUrl: null })).toBe('confirmed');
    expect(nextStep({ ...base, paymentStatus: 'PAID' })).toBe('confirmed');
    expect(nextStep(base)).toBe('pay');
    expect(nextStep({ ...base, paymentStatus: 'FAILED' })).toBe('order');
    expect(nextStep({ ...base, paymentUrl: null })).toBe('order');
  });
});
