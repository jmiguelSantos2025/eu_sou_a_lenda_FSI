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
      if (circleBlocked({ x: nextX, y }, radius, tileSize, passable)) {
        blockedX = true;
      } else {
        x = nextX;
      }
    }

    if (!blockedY) {
      const nextY = y + stepY;
      if (circleBlocked({ x, y: nextY }, radius, tileSize, passable)) {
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
