import {
  formatPhone,
  isCompletePhone,
  isValidCode,
  maskPhoneInput,
  nationalDigits,
  otpDigits,
  toE164,
} from './phone';

describe('nationalDigits', () => {
  it('reads what the shopper types after the +994 prefix', () => {
    expect(nationalDigits('+994 5')).toBe('5');
    expect(nationalDigits('+994 50 123 45 67')).toBe('501234567');
  });

  it('drops the trunk zero of a local number', () => {
    expect(nationalDigits('050 123 45 67')).toBe('501234567');
    expect(nationalDigits('0994123456')).toBe('994123456');
  });

  it('drops the country code of a pasted international number', () => {
    expect(nationalDigits('+994501234567')).toBe('501234567');
    expect(nationalDigits('994501234567')).toBe('501234567');
    expect(nationalDigits('00994501234567')).toBe('501234567');
  });

  it('keeps a national number that starts with 99', () => {
    expect(nationalDigits('99 412 34 56')).toBe('994123456');
  });

  it('empties when the shopper deletes into the prefix', () => {
    expect(nationalDigits('+994 ')).toBe('');
    expect(nationalDigits('+99')).toBe('');
    expect(nationalDigits('')).toBe('');
  });

  it('stops at nine digits', () => {
    expect(nationalDigits('+994 50 123 45 6789')).toBe('501234567');
  });
});

describe('formatPhone', () => {
  it('groups the number as 2 3 2 2 after +994', () => {
    expect(formatPhone('501234567')).toBe('+994 50 123 45 67');
    expect(formatPhone('5012')).toBe('+994 50 12');
    expect(formatPhone('')).toBe('');
  });
});

describe('maskPhoneInput', () => {
  it('formats every keystroke', () => {
    expect(maskPhoneInput('5')).toBe('+994 5');
    expect(maskPhoneInput('+994 50 1')).toBe('+994 50 1');
    expect(maskPhoneInput('+994 50 ')).toBe('+994 50');
    expect(maskPhoneInput('+994 ')).toBe('');
  });

  it('is stable on its own output', () => {
    const masked = maskPhoneInput('0501234567');
    expect(maskPhoneInput(masked)).toBe(masked);
  });
});

describe('isCompletePhone and toE164', () => {
  it('needs nine digits that do not start with zero', () => {
    expect(isCompletePhone('501234567')).toBe(true);
    expect(isCompletePhone('50123456')).toBe(false);
    expect(isCompletePhone('012345678')).toBe(false);
  });

  it('sends E.164, which the API requires', () => {
    expect(toE164('501234567')).toBe('+994501234567');
  });
});

describe('otp code', () => {
  it('keeps digits only, up to six', () => {
    expect(otpDigits('12 34-56 78')).toBe('123456');
    expect(otpDigits('Your code: 4821')).toBe('4821');
  });

  it('accepts exactly six digits', () => {
    expect(isValidCode('123456')).toBe(true);
    expect(isValidCode('12345')).toBe(false);
    expect(isValidCode('12345a')).toBe(false);
  });
});
