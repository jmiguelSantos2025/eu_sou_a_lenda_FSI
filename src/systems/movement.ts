import { length, normalize, type Vec2 } from '../core/math';

export function approachVelocity(
  current: Vec2,
  target: Vec2,
  maxSpeed: number,
  accelTime: number,
  decelTime: number,
  dt: number,
): Vec2 {
  const targetSpeed = length(target);
  const currentSpeed = length(current);
  const decelerating = targetSpeed < currentSpeed || targetSpeed === 0;
  const time = decelerating ? Math.max(0.0001, decelTime) : Math.max(0.0001, accelTime);
  const maxChange = (maxSpeed / time) * dt;
  const delta = { x: target.x - current.x, y: target.y - current.y };
  const deltaLength = length(delta);
  if (deltaLength <= maxChange) return { ...target };
  const direction = normalize(delta);
  const next = {
    x: current.x + direction.x * maxChange,
    y: current.y + direction.y * maxChange,
  };
  if (Math.abs(next.x) < 0.0001) next.x = 0;
  if (Math.abs(next.y) < 0.0001) next.y = 0;
  return next;
}
