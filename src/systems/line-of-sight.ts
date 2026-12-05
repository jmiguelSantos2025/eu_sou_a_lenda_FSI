import type { Vec2 } from '../core/math';

export type SightPassable = (tileX: number, tileY: number) => boolean;

export function hasLineOfSight(
  from: Vec2,
  to: Vec2,
  tileSize: number,
  passable: SightPassable,
): boolean {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 0.0001) return true;

  const endX = Math.floor(to.x / tileSize);
  const endY = Math.floor(to.y / tileSize);
  const steps = Math.max(1, Math.ceil(distance / 2));
  for (let step = 1; step < steps; step++) {
    const t = step / steps;
    const tx = Math.floor((from.x + dx * t) / tileSize);
    const ty = Math.floor((from.y + dy * t) / tileSize);
    if (tx === endX && ty === endY) continue;
    if (!passable(tx, ty)) return false;
  }
  return true;
}
