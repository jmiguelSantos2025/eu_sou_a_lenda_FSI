import type { Vec2 } from '../core/math';

export interface MoveResult {
  pos: Vec2;
  blockedX: boolean;
  blockedY: boolean;
}

export type TilePassable = (tileX: number, tileY: number) => boolean;

export interface TileSolidBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type TileBounds = (tileX: number, tileY: number) => TileSolidBounds | null;

function circleRectOverlap(pos: Vec2, radius: number, rect: TileSolidBounds): boolean {
  const closestX = Math.max(rect.x, Math.min(pos.x, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(pos.y, rect.y + rect.height));
  const dx = pos.x - closestX;
  const dy = pos.y - closestY;
  return dx * dx + dy * dy < radius * radius;
}

export function circleBlocked(
  pos: Vec2,
  radius: number,
  tileSize: number,
  passable: TilePassable,
  bounds?: TileBounds,
): boolean {
  const minX = Math.floor((pos.x - radius) / tileSize);
  const maxX = Math.floor((pos.x + radius - 0.001) / tileSize);
  const minY = Math.floor((pos.y - radius) / tileSize);
  const maxY = Math.floor((pos.y + radius - 0.001) / tileSize);
  for (let ty = minY; ty <= maxY; ty++) {
    for (let tx = minX; tx <= maxX; tx++) {
      if (passable(tx, ty)) continue;
      const local = bounds?.(tx, ty);
      if (!local) return true;
      const rect = {
        x: tx * tileSize + local.x,
        y: ty * tileSize + local.y,
        width: local.width,
        height: local.height,
      };
      if (circleRectOverlap(pos, radius, rect)) return true;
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
  bounds?: TileBounds,
): MoveResult {
  const distance = Math.hypot(delta.x, delta.y);
  const maxStep = Math.max(1, Math.min(radius, tileSize / 2));
  const steps = Math.max(1, Math.ceil(distance / maxStep));
  const stepX = delta.x / steps;
  const stepY = delta.y / steps;

  let x = pos.x;
  let y = pos.y;
  let blockedX = false;
  let blockedY = false;

  for (let step = 0; step < steps; step++) {
    if (!blockedX) {
      const nextX = x + stepX;
      if (circleBlocked({ x: nextX, y }, radius, tileSize, passable, bounds)) {
        blockedX = true;
      } else {
        x = nextX;
      }
    }

    if (!blockedY) {
      const nextY = y + stepY;
      if (circleBlocked({ x, y: nextY }, radius, tileSize, passable, bounds)) {
        blockedY = true;
      } else {
        y = nextY;
      }
    }
  }

  return { pos: { x, y }, blockedX, blockedY };
}

export function tileOf(pos: Vec2, tileSize: number): { x: number; y: number } {
  return { x: Math.floor(pos.x / tileSize), y: Math.floor(pos.y / tileSize) };
}

export interface SweepResult {
  pos: Vec2;
  blocked: boolean;
}

export function sweepPoint(
  pos: Vec2,
  delta: Vec2,
  maxStep: number,
  blocked: (point: Vec2) => boolean,
): SweepResult {
  const distance = Math.hypot(delta.x, delta.y);
  const stepSize = Math.max(1, maxStep);
  const steps = Math.max(1, Math.ceil(distance / stepSize));
  const stepX = delta.x / steps;
  const stepY = delta.y / steps;
  let x = pos.x;
  let y = pos.y;
  for (let step = 0; step < steps; step++) {
    const next = { x: x + stepX, y: y + stepY };
    if (blocked(next)) return { pos: { x, y }, blocked: true };
    x = next.x;
    y = next.y;
  }
  return { pos: { x, y }, blocked: false };
}
