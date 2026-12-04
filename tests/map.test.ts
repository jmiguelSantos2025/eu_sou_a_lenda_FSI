import { describe, expect, it } from 'vitest';
import {
  DISTRICT,
  isEnemyPassableTile,
  isPlayerPassableTile,
  parseMap,
  tileAt,
  tileCenter,
} from '../src/data/map/district';
import { findPath } from '../src/core/astar';
import { MAP_COLS, MAP_ROWS, TILE_SIZE } from '../src/data/config';

describe('mapa do bairro', () => {
  it('tem dimensões 60x40', () => {
    expect(DISTRICT.cols).toBe(MAP_COLS);
    expect(DISTRICT.rows).toBe(MAP_ROWS);
  });

  it('tem spawn do jogador em piso', () => {
    expect(tileAt(DISTRICT, DISTRICT.playerSpawn.x, DISTRICT.playerSpawn.y)).toBe('S');
    expect(isPlayerPassableTile('S')).toBe(true);
  });

  it('bordas são sólidas', () => {
    expect(isPlayerPassableTile(tileAt(DISTRICT, 0, 0))).toBe(false);
    expect(isPlayerPassableTile(tileAt(DISTRICT, MAP_COLS - 1, MAP_ROWS - 1))).toBe(false);
  });

  it('contém ninhos e itens', () => {
    expect(DISTRICT.nests.length).toBeGreaterThanOrEqual(6);
    expect(DISTRICT.itemSpawns.length).toBeGreaterThanOrEqual(8);
  });

  it('distingue passabilidade jogador/inimigo em janelas', () => {
    expect(isPlayerPassableTile('W')).toBe(false);
    expect(isEnemyPassableTile('W')).toBe(true);
    expect(isEnemyPassableTile('D')).toBe(true);
    expect(isEnemyPassableTile('#')).toBe(false);
  });

  it('tem caminho do spawn para fora da casa', () => {
    const start = DISTRICT.playerSpawn;
    const goal = { x: 30, y: 19 };
    const path = findPath(
      start,
      goal,
      (x, y) => isPlayerPassableTile(tileAt(DISTRICT, x, y)),
      DISTRICT.cols,
      DISTRICT.rows,
    );
    expect(path).not.toBeNull();
    expect(path?.length).toBeGreaterThan(0);
  });

  it('converte tile em centro', () => {
    expect(tileCenter({ x: 0, y: 0 })).toEqual({ x: TILE_SIZE / 2, y: TILE_SIZE / 2 });
  });

  it('rejeita mapas inválidos', () => {
    expect(() => parseMap('')).toThrow();
    expect(() => parseMap('SX\n')).toThrow();
    expect(() => parseMap('..\n...\n')).toThrow();
  });
});
