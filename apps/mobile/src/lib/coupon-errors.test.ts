import { ApiError } from '../api/http';
import { CouponFlowError, couponProblem, couponProblemFromText, runCouponStage } from './coupon-errors';

describe('couponProblemFromText', () => {
  it('maps every rejection the API sends', () => {
    expect(couponProblemFromText('Coupon not found')).toBe('notFound');
    expect(couponProblemFromText('Coupon is not active')).toBe('notActive');
    expect(couponProblemFromText('Coupon is not valid yet')).toBe('notActive');
    expect(couponProblemFromText('Coupon has expired')).toBe('expired');
    expect(couponProblemFromText('Coupon usage limit reached')).toBe('usedUp');
    expect(couponProblemFromText('Coupon does not apply to the items in the cart')).toBe('notApplicable');
    expect(couponProblemFromText('Order total is below the coupon minimum')).toBe('belowMinimum');
  });

  it('falls back to a general message for text it does not know', () => {
    expect(couponProblemFromText('Kupon etibarsızdır')).toBe('rejected');
  });

  it('means no problem when there is no text', () => {
    expect(couponProblemFromText(null)).toBeNull();
    expect(couponProblemFromText('  ')).toBeNull();
  });
});

describe('couponProblem', () => {
  it('reads the coupon rejection text only when applying the coupon', () => {
    expect(couponProblem('coupon', new ApiError(400, 'Coupon has expired'))).toBe('expired');
    expect(couponProblem('sync', new ApiError(400, 'Coupon has expired'))).toBe('cartUnavailable');
  });

  it('reports cart lines the server refuses while syncing', () => {
    expect(couponProblem('sync', new ApiError(409, 'Only 2 left in stock'))).toBe('cartUnavailable');
    expect(couponProblem('sync', new ApiError(404, 'Item not found'))).toBe('cartUnavailable');
  });

  it('asks for sign-in, reports the connection and falls back to failed', () => {
    expect(couponProblem('coupon', new ApiError(401, 'Authentication required'))).toBe('signIn');
    expect(couponProblem('sync', new TypeError('Network request failed'))).toBe('network');
    expect(couponProblem('coupon', new ApiError(500, 'Internal error'))).toBe('failed');
  });
});

describe('runCouponStage', () => {
  it('passes the result through', async () => {
    await expect(runCouponStage('sync', async () => 7)).resolves.toBe(7);
  });

  it('turns a failure into a coupon problem', async () => {
    const failing = runCouponStage('coupon', async () => {
      throw new ApiError(400, 'Coupon not found');
    });
    await expect(failing).rejects.toBeInstanceOf(CouponFlowError);
    await expect(failing).rejects.toMatchObject({ problem: 'notFound' });
  });
});
