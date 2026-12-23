import {
  addMoney,
  compareMoney,
  discountPercent,
  formatMoney,
  multiplyMoney,
  parseMoney,
  progressToward,
  remainingFor,
  sumMoney,
} from './money';

describe('money', () => {
  it('adds without floating point drift', () => {
    expect(addMoney('0.10', '0.20')).toBe('0.30');
    expect(sumMoney(['0.10', '0.20', '0.30'])).toBe('0.60');
  });

  it('multiplies a unit price by a quantity', () => {
    expect(multiplyMoney('12.50', 3)).toBe('37.50');
    expect(multiplyMoney('19.99', 7)).toBe('139.93');
  });

  it('rounds half up to two decimals', () => {
    expect(multiplyMoney('0.125', 1)).toBe('0.13');
    expect(multiplyMoney('1.005', 1)).toBe('1.01');
  });

  it('treats missing or malformed values as zero', () => {
    expect(parseMoney(null).toString()).toBe('0');
    expect(parseMoney('abc').toString()).toBe('0');
    expect(sumMoney([])).toBe('0.00');
  });

  it('formats with the manat symbol', () => {
    expect(formatMoney('5')).toBe('5.00 ₼');
    expect(formatMoney('1234.5')).toBe('1234.50 ₼');
  });

  it('compares amounts numerically', () => {
    expect(compareMoney('9.99', '10.00')).toBe(-1);
    expect(compareMoney('10.00', '10.0')).toBe(0);
    expect(compareMoney('100.00', '99.99')).toBe(1);
  });

  it('computes discount percent from compare-at price', () => {
    expect(discountPercent('75.00', '100.00')).toBe(25);
    expect(discountPercent('100.00', '100.00')).toBe(0);
    expect(discountPercent('100.00', null)).toBe(0);
    expect(discountPercent('120.00', '100.00')).toBe(0);
  });

  it('computes free delivery remainder and progress', () => {
    expect(remainingFor('50.00', '32.50')).toBe('17.50');
    expect(remainingFor('50.00', '80.00')).toBe('0.00');
    expect(progressToward('50.00', '25.00')).toBe(0.5);
    expect(progressToward('50.00', '80.00')).toBe(1);
    expect(progressToward('0', '10')).toBe(1);
  });
});
