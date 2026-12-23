import { formatCountdown, secondsUntil } from './countdown';

describe('secondsUntil', () => {
  it('rounds up partial seconds so the button never shows 0:00 while disabled', () => {
    expect(secondsUntil(60000, 0)).toBe(60);
    expect(secondsUntil(60000, 59001)).toBe(1);
    expect(secondsUntil(60000, 60000)).toBe(0);
  });

  it('never goes below zero', () => {
    expect(secondsUntil(0, 5000)).toBe(0);
  });
});

describe('formatCountdown', () => {
  it('shows minutes and padded seconds', () => {
    expect(formatCountdown(60)).toBe('1:00');
    expect(formatCountdown(42)).toBe('0:42');
    expect(formatCountdown(5)).toBe('0:05');
  });
});
