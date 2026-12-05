import { describe, expect, it } from 'vitest';
import { findDropPosition } from '../src/systems/loot';

const passable = (x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < 6 && y < 6 && !(x === 1 && y === 1);

describe('posicao de drop', () => {
  it('descarta offsets em tile solido e usa um ponto passavel', () => {
    const offsets = [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: -12, y: 0 },
    ];
    let index = 0;
    const result = findDropPosition(
      { x: 20, y: 24 },
      () => offsets[index++] ?? { x: 0, y: 0 },
      16,
      passable,
    );
    expect(result).not.toBeNull();
    if (!result) return;
    expect(result.x).toBeLessThan(16);
    expect(passable(Math.floor(result.x / 16), Math.floor(result.y / 16))).toBe(true);
  });

  it('retorna null quando nao ha ponto passavel', () => {
    const result = findDropPosition(
      { x: 24, y: 24 },
      () => ({ x: 0, y: 0 }),
      16,
      () => false,
    );
    expect(result).toBeNull();
  });
});
