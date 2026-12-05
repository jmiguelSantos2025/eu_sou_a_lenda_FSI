import { describe, expect, it } from 'vitest';
import {
  applyKnockback,
  inMeleeArc,
  projectileHits,
  scaledDamage,
  segmentCircleHit,
} from '../src/systems/combat';

describe('combat', () => {
  it('acerta alvo dentro do arco frontal', () => {
    expect(inMeleeArc({ x: 0, y: 0 }, { x: 1, y: 0 }, 30, 0.5, { x: 20, y: 0 }, 8)).toBe(true);
  });

  it('não acerta alvo atrás ou fora do alcance', () => {
    expect(inMeleeArc({ x: 0, y: 0 }, { x: 1, y: 0 }, 30, 0.5, { x: -20, y: 0 }, 8)).toBe(false);
    expect(inMeleeArc({ x: 0, y: 0 }, { x: 1, y: 0 }, 10, 0.5, { x: 30, y: 0 }, 8)).toBe(false);
  });

  it('considera raio do alvo no alcance', () => {
    expect(inMeleeArc({ x: 0, y: 0 }, { x: 1, y: 0 }, 10, 0.5, { x: 16, y: 0 }, 8)).toBe(true);
  });

  it('detecta colisão de projétil', () => {
    expect(projectileHits({ x: 0, y: 0 }, 2, { x: 3, y: 0 }, 2)).toBe(true);
    expect(projectileHits({ x: 0, y: 0 }, 1, { x: 10, y: 0 }, 2)).toBe(false);
  });

  it('detecta alvo entre a posicao anterior e a nova do projetil', () => {
    expect(segmentCircleHit({ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 10, y: 0 }, 3)).toBe(true);
    expect(segmentCircleHit({ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 10, y: 10 }, 3)).toBe(false);
  });

  it('aplica dano escalado e knockback', () => {
    expect(scaledDamage(10, 1.5)).toBe(15);
    expect(scaledDamage(1, 0.1)).toBe(1);
    const kb = applyKnockback({ x: 10, y: 0 }, { x: 0, y: 0 }, 5);
    expect(kb).toEqual({ x: 5, y: 0 });
    expect(applyKnockback({ x: 0, y: 0 }, { x: 0, y: 0 }, 5)).toEqual({ x: 0, y: 0 });
  });
});
