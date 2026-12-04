import type { Canvas } from 'excalibur';
import type { ParsedMap, TileKind } from '../data/map/district';
import { COLORS, TILE_SIZE } from '../data/config';
import { pixelGraphic } from './sprites';

function hash2(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

function drawGrass(ctx: CanvasRenderingContext2D, px: number, py: number, x: number, y: number): void {
  const h = hash2(x, y);
  ctx.fillStyle = (h & 1) === 0 ? COLORS.grass : COLORS.grassDark;
  ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = COLORS.grassLight;
  const count = 2 + (h % 3);
  for (let i = 0; i < count; i++) {
    const sx = px + 2 + ((h >> (i * 3)) % 12);
    const sy = py + 2 + ((h >> (i * 2 + 5)) % 12);
    ctx.fillRect(sx, sy, 1, 1);
  }
}

function drawRoad(ctx: CanvasRenderingContext2D, px: number, py: number, x: number, y: number): void {
  ctx.fillStyle = COLORS.road;
  ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
  const h = hash2(x, y);
  ctx.fillStyle = '#34343a';
  ctx.fillRect(px + (h % 10), py + ((h >> 4) % 10), 3, 2);
  if (y === 19 || x === 30) {
    ctx.fillStyle = COLORS.roadLine;
    ctx.fillRect(px + 2, py + 7, 5, 1);
    ctx.fillRect(px + 10, py + 7, 4, 1);
  }
}

function drawSidewalk(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  x: number,
  y: number,
): void {
  ctx.fillStyle = COLORS.sidewalk;
  ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = '#4a4844';
  ctx.fillRect(px, py + 7, TILE_SIZE, 1);
  ctx.fillRect(px + 7, py, 1, TILE_SIZE);
  if ((hash2(x, y) & 3) === 0) {
    ctx.fillStyle = '#605e58';
    ctx.fillRect(px + 3, py + 3, 2, 2);
  }
}

function drawFloor(ctx: CanvasRenderingContext2D, px: number, py: number, x: number, y: number): void {
  ctx.fillStyle = (hash2(x, y) & 1) === 0 ? COLORS.floor : COLORS.floorAlt;
  ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = '#3d3328';
  ctx.fillRect(px, py + 15, TILE_SIZE, 1);
  ctx.fillRect(px + 15, py, 1, TILE_SIZE);
}

function drawWall(ctx: CanvasRenderingContext2D, px: number, py: number, x: number, y: number): void {
  ctx.fillStyle = COLORS.wall;
  ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = COLORS.wallShadow;
  ctx.fillRect(px, py + 12, TILE_SIZE, 4);
  ctx.fillRect(px + 12, py, 4, TILE_SIZE);
  ctx.fillStyle = COLORS.wallTop;
  ctx.fillRect(px, py, TILE_SIZE, 2);
  const offset = (y & 1) === 0 ? 0 : 4;
  ctx.fillStyle = '#3a2d27';
  ctx.fillRect(px + 3 + offset, py + 5, 5, 1);
  ctx.fillRect(px + 10 - offset, py + 9, 4, 1);
  if ((hash2(x, y) & 7) === 0) {
    ctx.fillStyle = '#6b5548';
    ctx.fillRect(px + 2, py + 3, 2, 2);
  }
}

function drawDoor(ctx: CanvasRenderingContext2D, px: number, py: number): void {
  ctx.fillStyle = COLORS.wallShadow;
  ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = COLORS.door;
  ctx.fillRect(px + 2, py + 1, 12, 15);
  ctx.fillStyle = '#5c3719';
  ctx.fillRect(px + 4, py + 2, 1, 13);
  ctx.fillRect(px + 8, py + 2, 1, 13);
  ctx.fillRect(px + 12, py + 2, 1, 13);
  ctx.fillStyle = '#d8c27a';
  ctx.fillRect(px + 11, py + 8, 1, 1);
}

function drawWindow(ctx: CanvasRenderingContext2D, px: number, py: number): void {
  ctx.fillStyle = COLORS.wall;
  ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
  ctx.fillStyle = '#2b211d';
  ctx.fillRect(px + 2, py + 2, 12, 12);
  ctx.fillStyle = COLORS.window;
  ctx.fillRect(px + 3, py + 3, 10, 10);
  ctx.fillStyle = '#7fa6bd';
  ctx.fillRect(px + 4, py + 4, 4, 4);
  ctx.fillStyle = '#2b211d';
  ctx.fillRect(px + 8, py + 3, 1, 10);
  ctx.fillRect(px + 3, py + 8, 10, 1);
}

function drawBush(ctx: CanvasRenderingContext2D, px: number, py: number): void {
  ctx.fillStyle = COLORS.bush;
  ctx.fillRect(px + 2, py + 5, 12, 8);
  ctx.fillRect(px + 4, py + 3, 8, 11);
  ctx.fillStyle = '#3f6a45';
  ctx.fillRect(px + 4, py + 5, 3, 3);
  ctx.fillRect(px + 9, py + 8, 2, 2);
}

function drawNest(ctx: CanvasRenderingContext2D, px: number, py: number): void {
  ctx.fillStyle = COLORS.nest;
  ctx.fillRect(px + 1, py + 4, 14, 11);
  ctx.fillStyle = '#2a1c20';
  ctx.fillRect(px + 3, py + 6, 10, 7);
  ctx.fillStyle = COLORS.blood;
  ctx.fillRect(px + 5, py + 8, 2, 2);
  ctx.fillRect(px + 10, py + 10, 2, 1);
}

function neighborIs(map: ParsedMap, x: number, y: number, kinds: ReadonlySet<TileKind>): boolean {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tile = map.tiles[y + dy]?.[x + dx];
      if (tile && kinds.has(tile)) return true;
    }
  }
  return false;
}

const ROAD_NEIGHBORS: ReadonlySet<TileKind> = new Set<TileKind>(['=', ',']);
const HOUSE_NEIGHBORS: ReadonlySet<TileKind> = new Set<TileKind>(['F', '#', 'D', 'W']);

export function renderGround(map: ParsedMap): Canvas {
  const width = map.cols * TILE_SIZE;
  const height = map.rows * TILE_SIZE;
  return pixelGraphic(width, height, (ctx) => {
    for (let y = 0; y < map.rows; y++) {
      for (let x = 0; x < map.cols; x++) {
        const tile = map.tiles[y]?.[x] as TileKind;
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;
        if (tile === '=') drawRoad(ctx, px, py, x, y);
        else if (tile === ',') drawSidewalk(ctx, px, py, x, y);
        else if (tile === 'F') drawFloor(ctx, px, py, x, y);
        else if (tile === '#') drawWall(ctx, px, py, x, y);
        else if (tile === 'D') drawDoor(ctx, px, py);
        else if (tile === 'W') drawWindow(ctx, px, py);
        else if (tile === 'o') {
          drawGrass(ctx, px, py, x, y);
          drawBush(ctx, px, py);
        } else if (tile === 'N') {
          drawGrass(ctx, px, py, x, y);
          drawNest(ctx, px, py);
        } else if (tile === 'I' || tile === 'S') {
          if (neighborIs(map, x, y, HOUSE_NEIGHBORS)) drawFloor(ctx, px, py, x, y);
          else drawGrass(ctx, px, py, x, y);
        } else if (tile === 'T' || tile === 'C' || tile === 'L') {
          if (neighborIs(map, x, y, ROAD_NEIGHBORS)) drawRoad(ctx, px, py, x, y);
          else drawGrass(ctx, px, py, x, y);
        } else {
          drawGrass(ctx, px, py, x, y);
        }
      }
    }
  });
}
