import { describe, expect, it } from 'vitest';
import { hasLineOfSight } from '../src/systems/line-of-sight';

const passable = (x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < 8 && y < 8 && !(x === 1 && y === 1);

describe('linha de visao', () => {
  it('bloqueia parede entre origem e alvo', () => {
    expect(hasLineOfSight({ x: 8, y: 24 }, { x: 40, y: 24 }, 16, passable)).toBe(false);
  });

  it('permite linha livre', () => {
    expect(hasLineOfSight({ x: 8, y: 8 }, { x: 40, y: 8 }, 16, passable)).toBe(true);
  });

  it('permite mirar um tile solido adjacente (barricada/janela)', () => {
    expect(hasLineOfSight({ x: 8, y: 24 }, { x: 24, y: 24 }, 16, passable)).toBe(true);
  });

  it('bloqueia barricada no meio do caminho', () => {
    const withBarricade = (x: number, y: number): boolean =>
      passable(x, y) && !(x === 2 && y === 1);
    expect(hasLineOfSight({ x: 8, y: 24 }, { x: 56, y: 24 }, 16, withBarricade)).toBe(false);
  });
});
