import { describe, expect, it } from 'vitest';
import { countAlive } from '../src/systems/enemy-count';

describe('contagem de inimigos', () => {
  it('nao conta mortos nem removidos', () => {
    expect(
      countAlive([
        { isDead: false },
        { isDead: true },
        { isDead: false, isKilled: true },
        { isDead: true, isKilled: true },
      ]),
    ).toBe(1);
  });
});
