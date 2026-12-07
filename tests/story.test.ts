import { describe, expect, it } from 'vitest';
import { MAP_COLS, MAP_ROWS, TILE_SIZE } from '../src/data/config';
import { DISTRICT, isPlayerPassableTile, tileAt, tileCenter } from '../src/data/map/district';
import { STORY_NPCS } from '../src/data/story';
import { distance } from '../src/core/math';

describe('historia no mapa', () => {
  it('espalha NPCs em tiles passaveis e unicos', () => {
    expect(STORY_NPCS.length).toBeGreaterThanOrEqual(4);
    const ids = new Set<string>();
    const tiles = new Set<string>();
    for (const npc of STORY_NPCS) {
      expect(npc.tile.x).toBeGreaterThanOrEqual(0);
      expect(npc.tile.y).toBeGreaterThanOrEqual(0);
      expect(npc.tile.x).toBeLessThan(MAP_COLS);
      expect(npc.tile.y).toBeLessThan(MAP_ROWS);
      expect(isPlayerPassableTile(tileAt(DISTRICT, npc.tile.x, npc.tile.y))).toBe(true);
      expect(ids.has(npc.id)).toBe(false);
      expect(tiles.has(`${npc.tile.x},${npc.tile.y}`)).toBe(false);
      ids.add(npc.id);
      tiles.add(`${npc.tile.x},${npc.tile.y}`);
      expect(npc.lines.length).toBeGreaterThan(0);
      expect(npc.repeatLines.length).toBeGreaterThan(0);
    }
  });

  it('mantem os NPCs longe do spawn e entre si', () => {
    const spawn = tileCenter(DISTRICT.playerSpawn);
    for (let i = 0; i < STORY_NPCS.length; i++) {
      const a = STORY_NPCS[i]!;
      const aPos = tileCenter(a.tile);
      expect(distance(aPos, spawn)).toBeGreaterThan(64);
      for (let j = i + 1; j < STORY_NPCS.length; j++) {
        const b = STORY_NPCS[j]!;
        expect(distance(aPos, tileCenter(b.tile))).toBeGreaterThan(120);
      }
    }
    expect(TILE_SIZE).toBe(16);
  });
});
