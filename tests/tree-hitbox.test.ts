import { describe, expect, it } from 'vitest';
import { circleBlocked, moveCircle, type TileBounds } from '../src/systems/collision';
import { TREE_TRUNK_BOUNDS, solidBoundsForTile } from '../src/data/map/district';

const treeTile = (x: number, y: number) => !(x === 2 && y === 1);
const treeBounds: TileBounds = (x, y) => solidBoundsForTile(x === 2 && y === 1 ? 'T' : '.');

describe('hitbox da arvore', () => {
  it('usa apenas o tronco, nao o tile inteiro', () => {
    expect(solidBoundsForTile('T')).toEqual(TREE_TRUNK_BOUNDS);
    expect(solidBoundsForTile('.')).toBeNull();
    expect(circleBlocked({ x: 40, y: 20 }, 4, 16, treeTile, treeBounds)).toBe(false);
    expect(circleBlocked({ x: 40, y: 27 }, 4, 16, treeTile, treeBounds)).toBe(true);
  });

  it('deixa passar por cima da copa e trava no tronco', () => {
    const result = moveCircle(
      { x: 40, y: 18 },
      { x: 0, y: 14 },
      4,
      16,
      treeTile,
      treeBounds,
    );
    expect(result.blockedY).toBe(true);
    expect(result.pos.y).toBeLessThan(26);
  });
});
