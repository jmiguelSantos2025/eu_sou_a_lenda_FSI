import rawMap from './district.txt?raw';
import { TILE_SIZE } from '../config';
import type { GridPoint } from '../../core/astar';
import type { Vec2 } from '../../core/math';
import type { TileSolidBounds } from '../../systems/collision';

export type TileKind =
  '.' | ',' | '=' | '#' | 'F' | 'D' | 'W' | 'T' | 'o' | 'L' | 'C' | 'N' | 'I' | 'S';

const VALID_TILES = new Set<string>([
  '.',
  ',',
  '=',
  '#',
  'F',
  'D',
  'W',
  'T',
  'o',
  'L',
  'C',
  'N',
  'I',
  'S',
]);

const PLAYER_SOLID = new Set<string>(['#', 'T', 'C', 'W', 'L']);

export const TREE_TRUNK_BOUNDS: TileSolidBounds = { x: 6, y: 10, width: 4, height: 6 };

export function solidBoundsForTile(tile: TileKind | null): TileSolidBounds | null {
  return tile === 'T' ? TREE_TRUNK_BOUNDS : null;
}
const ENEMY_SOLID = new Set<string>(['#', 'T', 'C', 'L']);

export interface ParsedMap {
  cols: number;
  rows: number;
  tiles: TileKind[][];
  playerSpawn: GridPoint;
  nests: GridPoint[];
  itemSpawns: GridPoint[];
}

export function parseMap(text: string): ParsedMap {
  const rows = text
    .replace(/\r/g, '')
    .split('\n')
    .filter((line) => line.trim().length > 0);
  if (rows.length === 0) throw new Error('Mapa vazio');
  const cols = rows[0]?.length ?? 0;
  const tiles: TileKind[][] = [];
  let playerSpawn: GridPoint | null = null;
  const nests: GridPoint[] = [];
  const itemSpawns: GridPoint[] = [];

  for (let y = 0; y < rows.length; y++) {
    const line = rows[y] as string;
    if (line.length !== cols)
      throw new Error(`Linha ${y} com largura ${line.length}, esperado ${cols}`);
    const row: TileKind[] = [];
    for (let x = 0; x < cols; x++) {
      const char = line[x] as string;
      if (!VALID_TILES.has(char)) throw new Error(`Tile inválido '${char}' em (${x},${y})`);
      row.push(char as TileKind);
      if (char === 'S') playerSpawn = { x, y };
      if (char === 'N') nests.push({ x, y });
      if (char === 'I') itemSpawns.push({ x, y });
    }
    tiles.push(row);
  }

  if (!playerSpawn) throw new Error('Mapa sem spawn do jogador (S)');
  return { cols, rows: rows.length, tiles, playerSpawn, nests, itemSpawns };
}

export function tileAt(map: ParsedMap, x: number, y: number): TileKind | null {
  if (x < 0 || y < 0 || x >= map.cols || y >= map.rows) return null;
  return map.tiles[y]?.[x] ?? null;
}

export function tileCenter(point: GridPoint): Vec2 {
  return {
    x: point.x * TILE_SIZE + TILE_SIZE / 2,
    y: point.y * TILE_SIZE + TILE_SIZE / 2,
  };
}

export function isPlayerPassableTile(tile: TileKind | null): boolean {
  if (tile === null) return false;
  return !PLAYER_SOLID.has(tile);
}

export function isEnemyPassableTile(tile: TileKind | null): boolean {
  if (tile === null) return false;
  return !ENEMY_SOLID.has(tile);
}

export function isDoorOrWindow(tile: TileKind | null): boolean {
  return tile === 'D' || tile === 'W';
}

export const DISTRICT = parseMap(rawMap);
