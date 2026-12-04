import type { Vec2 } from '../core/math';

export interface CircleBody {
  pos: Vec2;
  radius: number;
}

export function circlesOverlap(a: CircleBody, b: CircleBody): boolean {
  const dx = a.pos.x - b.pos.x;
  const dy = a.pos.y - b.pos.y;
  const radius = a.radius + b.radius;
  return dx * dx + dy * dy <= radius * radius;
}

export class Hurtbox {
  constructor(public radius: number) {}
}
