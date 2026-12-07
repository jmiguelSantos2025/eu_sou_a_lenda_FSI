import { describe, expect, it } from 'vitest';
import { darknessAlpha } from '../src/core/lighting';

describe('lighting', () => {
  it('é claro de dia', () => {
    expect(darknessAlpha('day', 0)).toBe(0);
    expect(darknessAlpha('day', 1)).toBe(0);
  });

  it('escurece no entardecer', () => {
    expect(darknessAlpha('dusk', 0)).toBe(0);
    expect(darknessAlpha('dusk', 0.5)).toBeGreaterThan(0.1);
    expect(darknessAlpha('dusk', 1)).toBeGreaterThan(0.3);
  });

  it('noite é mais escura que o entardecer e o amanhecer clareia', () => {
    expect(darknessAlpha('night', 0)).toBeGreaterThan(darknessAlpha('dusk', 1));
    expect(darknessAlpha('dawn', 0)).toBeGreaterThan(0.5);
    expect(darknessAlpha('dawn', 1)).toBe(0);
  });
});
