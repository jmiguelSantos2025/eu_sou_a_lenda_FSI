import { describe, expect, it } from 'vitest';
import { hearsNoise } from '../src/core/noise';

describe('noise', () => {
  it('ouve dentro do raio do ruído ou do raio de despertar', () => {
    const noise = { pos: { x: 0, y: 0 }, radius: 50, source: 'player' as const };
    expect(hearsNoise({ x: 30, y: 0 }, 10, noise)).toBe(true);
    expect(hearsNoise({ x: 0, y: 30 }, 10, noise)).toBe(true);
    expect(hearsNoise({ x: 100, y: 0 }, 10, noise)).toBe(false);
    expect(hearsNoise({ x: 100, y: 0 }, 120, noise)).toBe(true);
  });
});
