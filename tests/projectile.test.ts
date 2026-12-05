import { describe, expect, it } from 'vitest';
import { sweepPoint } from '../src/systems/collision';

describe('varredura de projetil', () => {
  it('para antes da parede mesmo com passo maior que o tile', () => {
    const result = sweepPoint({ x: 8, y: 24 }, { x: 40, y: 0 }, 2, (point) => point.x >= 16);
    expect(result.blocked).toBe(true);
    expect(result.pos.x).toBeLessThan(16);
  });

  it('segue livre quando nao ha bloqueio', () => {
    const result = sweepPoint({ x: 8, y: 24 }, { x: 10, y: 0 }, 2, () => false);
    expect(result.blocked).toBe(false);
    expect(result.pos.x).toBe(18);
  });
});
