import { ApiError } from '../api/http';

export type CouponProblem =
  | 'notFound'
  | 'notActive'
  | 'expired'
  | 'usedUp'
  | 'notApplicable'
  | 'belowMinimum'
  | 'rejected'
  | 'cartUnavailable'
  | 'signIn'
  | 'network'
  | 'failed';

export type CouponStage = 'sync' | 'coupon';

const BAD_REQUEST = 400;
const UNAUTHORIZED = 401;
const NOT_FOUND = 404;
const CONFLICT = 409;

const COUPON_TEXT: readonly (readonly [string, CouponProblem])[] = [
  ['not found', 'notFound'],
  ['not active', 'notActive'],
  ['not valid yet', 'notActive'],
  ['expired', 'expired'],
  ['usage limit', 'usedUp'],
  ['does not apply', 'notApplicable'],
  ['below the coupon minimum', 'belowMinimum'],
];

export function couponProblemFromText(text: string | null): CouponProblem | null {
  if (text === null || text.trim() === '') return null;
  const lower = text.toLowerCase();
  return COUPON_TEXT.find(([fragment]) => lower.includes(fragment))?.[1] ?? 'rejected';
}

export function couponProblem(stage: CouponStage, cause: unknown): CouponProblem {
  if (!(cause instanceof ApiError)) return 'network';
  if (cause.status === UNAUTHORIZED) return 'signIn';
  if (stage === 'sync') {
    return cause.status === BAD_REQUEST || cause.status === NOT_FOUND || cause.status === CONFLICT
      ? 'cartUnavailable'
      : 'failed';
  }
  if (cause.status === BAD_REQUEST) return couponProblemFromText(cause.message) ?? 'rejected';
  return 'failed';
}

export class CouponFlowError extends Error {
  readonly problem: CouponProblem;

  constructor(problem: CouponProblem) {
    super(problem);
    this.name = 'CouponFlowError';
    this.problem = problem;
  }
}

export async function runCouponStage<T>(stage: CouponStage, work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (cause) {
    throw new CouponFlowError(couponProblem(stage, cause));
  }
}
