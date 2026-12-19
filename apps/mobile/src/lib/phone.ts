const MIN_DIGITS = 9;
const MAX_DIGITS = 15;
const OTP_LENGTH = 6;

export function normalizePhone(input: string): string {
  const trimmed = input.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (digits === '') return '';
  return trimmed.startsWith('+') ? `+${digits}` : digits;
}

export function isValidPhone(normalized: string): boolean {
  const digits = normalized.replace(/\D/g, '');
  return digits.length >= MIN_DIGITS && digits.length <= MAX_DIGITS;
}

export function isValidCode(code: string): boolean {
  return code.length === OTP_LENGTH && code.replace(/\D/g, '').length === OTP_LENGTH;
}
