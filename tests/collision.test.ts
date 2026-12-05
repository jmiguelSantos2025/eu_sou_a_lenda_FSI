import { describe, expect, it } from 'vitest';
import { circleBlocked, moveCircle, tileOf } from '../src/systems/collision';

const passable = (x: number, y: number) => x >= 0 && y >= 0 && x < 10 && y < 10;

describe('collision', () => {
  it('move livremente em área aberta', () => {
    const result = moveCircle({ x: 20, y: 20 }, { x: 5, y: 5 }, 4, 16, passable);
    expect(result.pos).toEqual({ x: 25, y: 25 });
    expect(result.blockedX).toBe(false);
    expect(result.blockedY).toBe(false);
  });

  it('bloqueia eixo X contra parede e desliza no Y', () => {
    const wall = (x: number, y: number) => passable(x, y) && !(x === 2 && y === 1);
    const result = moveCircle({ x: 20, y: 20 }, { x: 10, y: 10 }, 4, 16, wall);
    expect(result.blockedX).toBe(true);
    expect(result.pos.x).toBeLessThan(32 - 4);
    expect(result.pos.y).toBeGreaterThan(20);
    expect(circleBlocked(result.pos, 4, 16, wall)).toBe(false);
  });

  it('detecta círculo sobreposto a tile sólido', () => {
    expect(circleBlocked({ x: 40, y: 20 }, 4, 16, passable)).toBe(false);
    expect(circleBlocked({ x: 40, y: 20 }, 4, 16, (x) => x >= 3)).toBe(true);
  });

  it('converte posição em tile', () => {
    expect(tileOf({ x: 0, y: 0 }, 16)).toEqual({ x: 0, y: 0 });
    expect(tileOf({ x: 31.9, y: 48 }, 16)).toEqual({ x: 1, y: 3 });
  });
});
