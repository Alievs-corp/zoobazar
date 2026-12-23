const COUNTRY_PREFIX = '+994';
const COUNTRY_DIGITS = '994';
const NATIONAL_LENGTH = 9;
const NATIONAL_GROUPS: readonly number[] = [2, 3, 2, 2];
const INTERNATIONAL_LENGTH = COUNTRY_DIGITS.length + NATIONAL_LENGTH;
export const OTP_LENGTH = 6;

export function nationalDigits(input: string): string {
  const text = input.trim();
  if (`${COUNTRY_PREFIX} `.startsWith(text)) return '';
  if (text.startsWith(COUNTRY_PREFIX)) return text.slice(COUNTRY_PREFIX.length).replace(/\D/g, '').slice(0, NATIONAL_LENGTH);
  let digits = text.replace(/\D/g, '');
  if (digits.startsWith(`00${COUNTRY_DIGITS}`)) digits = digits.slice(2);
  if (digits.startsWith(COUNTRY_DIGITS) && digits.length >= INTERNATIONAL_LENGTH) digits = digits.slice(COUNTRY_DIGITS.length);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, NATIONAL_LENGTH);
}

export function formatPhone(national: string): string {
  if (national === '') return '';
  const groups: string[] = [];
  let offset = 0;
  for (const length of NATIONAL_GROUPS) {
    if (offset >= national.length) break;
    groups.push(national.slice(offset, offset + length));
    offset += length;
  }
  return `${COUNTRY_PREFIX} ${groups.join(' ')}`;
}

export function maskPhoneInput(input: string): string {
  return formatPhone(nationalDigits(input));
}

export function isCompletePhone(national: string): boolean {
  return /^[1-9]\d{8}$/.test(national);
}

export function toE164(national: string): string {
  return `${COUNTRY_PREFIX}${national}`;
}

export function otpDigits(input: string): string {
  return input.replace(/\D/g, '').slice(0, OTP_LENGTH);
}

export function isValidCode(code: string): boolean {
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code);
}
