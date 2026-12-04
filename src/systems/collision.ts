import type { Vec2 } from '../core/math';

export interface MoveResult {
  pos: Vec2;
  blockedX: boolean;
  blockedY: boolean;
}

export type TilePassable = (tileX: number, tileY: number) => boolean;

export function circleBlocked(
  pos: Vec2,
  radius: number,
  tileSize: number,
  passable: TilePassable,
): boolean {
  const minX = Math.floor((pos.x - radius) / tileSize);
  const maxX = Math.floor((pos.x + radius - 0.001) / tileSize);
  const minY = Math.floor((pos.y - radius) / tileSize);
  const maxY = Math.floor((pos.y + radius - 0.001) / tileSize);
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      if (!passable(tx, ty)) return true;
    }
  }
  return false;
}

export function moveCircle(
  pos: Vec2,
  delta: Vec2,
  radius: number,
  tileSize: number,
  passable: TilePassable,
): MoveResult {
  let x = pos.x;
  let y = pos.y;
  let blockedX = false;
  let blockedY = false;

  const nextX = x + delta.x;
  if (circleBlocked({ x: nextX, y }, radius, tileSize, passable)) {
    blockedX = true;
  } else {
    x = nextX;
  }

  const nextY = y + delta.y;
  if (circleBlocked({ x, y: nextY }, radius, tileSize, passable)) {
    blockedY = true;
  } else {
    y = nextY;
  }

  return { pos: { x, y }, blockedX, blockedY };
}

export function tileOf(pos: Vec2, tileSize: number): { x: number; y: number } {
  return { x: Math.floor(pos.x / tileSize), y: Math.floor(pos.y / tileSize) };
}
