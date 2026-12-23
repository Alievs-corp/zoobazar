import { rollOffset } from './roll-number';

describe('rollOffset', () => {
  it('does not move when the value is unchanged', () => {
    expect(rollOffset(3, 3)).toBe(0);
  });

  it('enters from below when the value grows', () => {
    expect(rollOffset(1, 2)).toBeGreaterThan(0);
  });

  it('enters from above when the value shrinks', () => {
    expect(rollOffset(2, 1)).toBeLessThan(0);
  });

  it('travels the same distance both ways', () => {
    expect(Math.abs(rollOffset(1, 9))).toBe(Math.abs(rollOffset(9, 1)));
  });
});
