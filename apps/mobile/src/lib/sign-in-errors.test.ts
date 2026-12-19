import { ApiError } from '../api/http';
import { needsNewCode, requestProblem, verifyProblem } from './sign-in-errors';

describe('requestProblem', () => {
  it('maps the request limit, a rejected number and other failures', () => {
    expect(requestProblem(new ApiError(429, 'Too many code requests, try again later'))).toBe('tooManyRequests');
    expect(requestProblem(new ApiError(400, 'Phone number must be in international format'))).toBe('invalidPhone');
    expect(requestProblem(new ApiError(503, 'Unavailable'))).toBe('failed');
  });

  it('treats a request that never reached the API as a connection problem', () => {
    expect(requestProblem(new TypeError('Network request failed'))).toBe('network');
  });
});

describe('verifyProblem', () => {
  it('maps the attempt limit and a rejected code', () => {
    expect(verifyProblem(new ApiError(429, 'Too many attempts, request a new code'))).toBe('tooManyAttempts');
    expect(verifyProblem(new ApiError(400, 'Invalid code'))).toBe('codeWrong');
    expect(verifyProblem(new ApiError(400, 'Code expired or not requested'))).toBe('codeExpired');
    expect(verifyProblem(new ApiError(500, 'Internal error'))).toBe('failed');
    expect(verifyProblem(new TypeError('Network request failed'))).toBe('network');
  });

  it('falls back to the combined message when the API text is not recognised', () => {
    expect(verifyProblem(new ApiError(400, 'Kod səhvdir'))).toBe('codeRejected');
    expect(verifyProblem(new ApiError(400, 'Validation failed'))).toBe('codeRejected');
    expect(verifyProblem(new ApiError(400, ''))).toBe('codeRejected');
  });

  it('ignores case in the API text', () => {
    expect(verifyProblem(new ApiError(400, 'CODE EXPIRED'))).toBe('codeExpired');
  });
});

describe('needsNewCode', () => {
  it('asks for a new code after the attempt limit or an expired code', () => {
    expect(needsNewCode('tooManyAttempts')).toBe(true);
    expect(needsNewCode('codeExpired')).toBe(true);
    expect(needsNewCode('codeWrong')).toBe(false);
    expect(needsNewCode('codeRejected')).toBe(false);
    expect(needsNewCode('tooManyRequests')).toBe(false);
  });
});
