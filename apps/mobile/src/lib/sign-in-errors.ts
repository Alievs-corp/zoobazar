import { ApiError } from '../api/http';

export type SignInProblem =
  | 'invalidPhone'
  | 'invalidCode'
  | 'codeRejected'
  | 'tooManyRequests'
  | 'tooManyAttempts'
  | 'network'
  | 'failed';

const BAD_REQUEST = 400;
const TOO_MANY_REQUESTS = 429;

export function requestProblem(cause: unknown): SignInProblem {
  if (!(cause instanceof ApiError)) return 'network';
  if (cause.status === TOO_MANY_REQUESTS) return 'tooManyRequests';
  if (cause.status === BAD_REQUEST) return 'invalidPhone';
  return 'failed';
}

export function verifyProblem(cause: unknown): SignInProblem {
  if (!(cause instanceof ApiError)) return 'network';
  if (cause.status === TOO_MANY_REQUESTS) return 'tooManyAttempts';
  if (cause.status === BAD_REQUEST) return 'codeRejected';
  return 'failed';
}

export function needsNewCode(problem: SignInProblem): boolean {
  return problem === 'tooManyAttempts';
}
