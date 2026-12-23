import { ApiError } from '../api/http';

export type SignInProblem =
  | 'invalidPhone'
  | 'invalidCode'
  | 'codeWrong'
  | 'codeExpired'
  | 'codeRejected'
  | 'tooManyRequests'
  | 'tooManyAttempts'
  | 'network'
  | 'failed';

const BAD_REQUEST = 400;
const TOO_MANY_REQUESTS = 429;
const EXPIRED_CODE_TEXT = 'expired';
const WRONG_CODE_TEXT = 'invalid code';

function rejectedCodeProblem(message: string): SignInProblem {
  const text = message.toLowerCase();
  if (text.includes(EXPIRED_CODE_TEXT)) return 'codeExpired';
  if (text.includes(WRONG_CODE_TEXT)) return 'codeWrong';
  return 'codeRejected';
}

export function requestProblem(cause: unknown): SignInProblem {
  if (!(cause instanceof ApiError)) return 'network';
  if (cause.status === TOO_MANY_REQUESTS) return 'tooManyRequests';
  if (cause.status === BAD_REQUEST) return 'invalidPhone';
  return 'failed';
}

export function verifyProblem(cause: unknown): SignInProblem {
  if (!(cause instanceof ApiError)) return 'network';
  if (cause.status === TOO_MANY_REQUESTS) return 'tooManyAttempts';
  if (cause.status === BAD_REQUEST) return rejectedCodeProblem(cause.message);
  return 'failed';
}

export function needsNewCode(problem: SignInProblem): boolean {
  return problem === 'tooManyAttempts' || problem === 'codeExpired';
}
