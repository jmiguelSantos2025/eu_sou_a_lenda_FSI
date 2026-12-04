import type { Vec2 } from '../core/math';
import { dot, length, normalize, sub } from '../core/math';

export function inMeleeArc(
  origin: Vec2,
  facing: Vec2,
  range: number,
  arcCos: number,
  targetPos: Vec2,
  targetRadius: number,
): boolean {
  const offset = sub(targetPos, origin);
  const dist = length(offset);
  if (dist > range + targetRadius) return false;
  if (dist <= 0.0001) return true;
  const direction = normalize(offset);
  return dot(direction, facing) >= arcCos;
}

export function projectileHits(
  projectilePos: Vec2,
  projectileRadius: number,
  targetPos: Vec2,
  targetRadius: number,
): boolean {
  const dx = projectilePos.x - targetPos.x;
  const dy = projectilePos.y - targetPos.y;
  const radius = projectileRadius + targetRadius;
  return dx * dx + dy * dy <= radius * radius;
}

export function scaledDamage(base: number, multiplier: number): number {
  return Math.max(1, Math.round(base * multiplier));
}

export function applyKnockback(pos: Vec2, origin: Vec2, strength: number): Vec2 {
  const offset = sub(pos, origin);
  if (length(offset) < 0.0001) return { x: 0, y: 0 };
  const dir = normalize(offset);
  return { x: dir.x * strength, y: dir.y * strength };
}
