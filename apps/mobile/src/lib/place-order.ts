import { apiRequest } from '../api/client';
import { ApiError } from '../api/http';
import type { Address, CheckoutQuote, CheckoutResult, Money, PaymentMethod, Uuid } from '../api/types';
import type { CartLine } from '../store/cart-math';
import { addressPayload, type AddressFields } from './address';
import { syncPricedCart } from './cart-sync';
import { forgetAttempt, pendingAttempt, startAttempt, type CheckoutAttempt } from './checkout-attempt';
import { CouponFlowError } from './coupon-errors';
import { compareMoney } from './money';

export type CheckoutProblem =
  | 'signIn'
  | 'network'
  | 'unconfirmed'
  | 'cartUnavailable'
  | 'coupon'
  | 'address'
  | 'priceChanged'
  | 'payment'
  | 'tooMany'
  | 'failed';

export class CheckoutError extends Error {
  readonly problem: CheckoutProblem;

  constructor(problem: CheckoutProblem) {
    super(problem);
    this.name = 'CheckoutError';
    this.problem = problem;
  }
}

export type AddressChoice =
  | { readonly kind: 'saved'; readonly id: Uuid }
  | { readonly kind: 'new'; readonly fields: AddressFields };

export interface OrderDraft {
  readonly lines: readonly CartLine[];
  readonly couponCode: string | null;
  readonly method: PaymentMethod;
  readonly address: AddressChoice;
  readonly shownTotal: Money | null;
}

export type NextStep = 'confirmed' | 'pay' | 'order';

const BAD_REQUEST = 400;
const UNAUTHORIZED = 401;
const CONFLICT = 409;
const TOO_MANY = 429;
const SERVER_ERROR = 500;
const UNAVAILABLE = 503;

function mentions(cause: ApiError, text: string): boolean {
  return cause.message.toLowerCase().includes(text);
}

export function preparationProblem(cause: unknown): CheckoutProblem {
  if (cause instanceof CheckoutError) return cause.problem;
  if (cause instanceof CouponFlowError) {
    switch (cause.problem) {
      case 'signIn':
      case 'network':
      case 'cartUnavailable':
      case 'failed':
        return cause.problem;
      default:
        return 'coupon';
    }
  }
  if (!(cause instanceof ApiError)) return 'network';
  if (cause.status === UNAUTHORIZED) return 'signIn';
  return cause.status === TOO_MANY ? 'tooMany' : 'failed';
}

function orderProblem(cause: unknown): CheckoutProblem {
  if (!(cause instanceof ApiError)) return 'unconfirmed';
  if (cause.status === UNAUTHORIZED) return 'signIn';
  if (cause.status === TOO_MANY) return 'tooMany';
  if (cause.status === UNAVAILABLE && mentions(cause, 'payment provider')) return 'payment';
  if (cause.status >= SERVER_ERROR) return 'unconfirmed';
  if (cause.status === CONFLICT && mentions(cause, 'conflicting update')) return 'unconfirmed';
  if (mentions(cause, 'coupon')) return 'coupon';
  if (cause.status === BAD_REQUEST && mentions(cause, 'address')) return 'address';
  return cause.status === CONFLICT ? 'cartUnavailable' : 'failed';
}

const MAY_HAVE_ORDERED: readonly CheckoutProblem[] = ['unconfirmed', 'signIn', 'tooMany'];

export async function loadQuote(lines: readonly CartLine[], couponCode: string | null): Promise<CheckoutQuote> {
  await syncPricedCart(lines, couponCode);
  return apiRequest<CheckoutQuote>('/checkout/quote');
}

export function quoteProblem(quote: CheckoutQuote): CheckoutProblem | null {
  if (quote.issues.length > 0) return 'cartUnavailable';
  return quote.couponError === null ? null : 'coupon';
}

async function addressIdOf(choice: AddressChoice, onAddressSaved: (address: Address) => void): Promise<Uuid> {
  if (choice.kind === 'saved') return choice.id;
  const address = await apiRequest<Address>('/me/addresses', { method: 'POST', body: addressPayload(choice.fields) });
  onAddressSaved(address);
  return address.id;
}

async function prepare(draft: OrderDraft, onAddressSaved: (address: Address) => void): Promise<CheckoutAttempt> {
  try {
    const quote = await loadQuote(draft.lines, draft.couponCode);
    const problem = quoteProblem(quote);
    if (problem !== null) throw new CheckoutError(problem);
    if (draft.shownTotal === null || compareMoney(quote.total, draft.shownTotal) !== 0) {
      throw new CheckoutError('priceChanged');
    }
    const addressId = await addressIdOf(draft.address, onAddressSaved);
    return startAttempt(draft.lines, draft.couponCode, draft.method, addressId);
  } catch (cause) {
    throw new CheckoutError(preparationProblem(cause));
  }
}

async function send(attempt: CheckoutAttempt): Promise<CheckoutResult> {
  try {
    const result = await apiRequest<CheckoutResult>('/payments/checkout', {
      method: 'POST',
      headers: { 'Idempotency-Key': attempt.key },
      body: { method: attempt.method, addressId: attempt.addressId },
    });
    forgetAttempt();
    return result;
  } catch (cause) {
    const problem = orderProblem(cause);
    if (!MAY_HAVE_ORDERED.includes(problem)) forgetAttempt();
    throw new CheckoutError(problem);
  }
}

let inFlight: Promise<CheckoutResult> | null = null;

export function placeOrder(
  draft: OrderDraft,
  onAddressSaved: (address: Address) => void = () => undefined,
): Promise<CheckoutResult> {
  inFlight ??= run(draft, onAddressSaved).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

async function run(draft: OrderDraft, onAddressSaved: (address: Address) => void): Promise<CheckoutResult> {
  const attempt = pendingAttempt(draft.lines, draft.couponCode) ?? (await prepare(draft, onAddressSaved));
  return send(attempt);
}

export function nextStep(result: CheckoutResult): NextStep {
  if (result.method === 'CASH_ON_DELIVERY' || result.paymentStatus === 'PAID') return 'confirmed';
  return result.paymentStatus === 'UNPAID' && result.paymentUrl !== null ? 'pay' : 'order';
}
