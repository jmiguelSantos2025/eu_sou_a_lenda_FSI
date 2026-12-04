import type { Vec2 } from './math';
import { distance } from './math';

export interface NoiseEvent {
  pos: Vec2;
  radius: number;
  source: 'player' | 'gun';
}

export function hearsNoise(origin: Vec2, wakeRadius: number, noise: NoiseEvent): boolean {
  const radius = Math.max(noise.radius, wakeRadius);
  return distance(origin, noise.pos) <= radius;
}
