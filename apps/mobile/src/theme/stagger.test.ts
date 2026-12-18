import { STAGGER_STEP, duration, staggerDelay } from '@zoobazar/design-tokens';

describe('staggerDelay', () => {
  it('starts at zero', () => {
    expect(staggerDelay(0)).toBe(0);
  });

  it('steps by the token step', () => {
    expect(staggerDelay(1)).toBe(STAGGER_STEP);
    expect(staggerDelay(3)).toBe(3 * STAGGER_STEP);
  });

  it('accepts a custom step', () => {
    expect(staggerDelay(2, 80)).toBe(160);
  });

  it('is capped at 300 ms', () => {
    expect(staggerDelay(50)).toBe(300);
    expect(staggerDelay(10, 80)).toBe(300);
  });

  it('never goes negative', () => {
    expect(staggerDelay(-4)).toBe(0);
  });

  it('keeps the slow duration for entries', () => {
    expect(duration.slow).toBe(420);
  });
});
