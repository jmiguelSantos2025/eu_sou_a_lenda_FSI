import { describe, expect, it } from 'vitest';
import { approachVelocity } from '../src/systems/movement';
import { length } from '../src/core/math';

const MAX = 62;
const ACCEL = 0.12;
const DECEL = 0.09;

describe('movimento P4', () => {
  it('acelera ate a velocidade maxima em 120 ms', () => {
    let velocity = { x: 0, y: 0 };
    for (let i = 0; i < 12; i++) {
      velocity = approachVelocity(velocity, { x: MAX, y: 0 }, MAX, ACCEL, DECEL, 0.01);
    }
    expect(velocity.x).toBeCloseTo(MAX, 5);
  });

  it('nao chega ao maximo em menos de 80 ms', () => {
    let velocity = { x: 0, y: 0 };
    for (let i = 0; i < 7; i++) {
      velocity = approachVelocity(velocity, { x: MAX, y: 0 }, MAX, ACCEL, DECEL, 0.01);
    }
    expect(velocity.x).toBeLessThan(MAX);
    expect(velocity.x).toBeGreaterThan(MAX * 0.4);
  });

  it('para em 90 ms', () => {
    let velocity = { x: MAX, y: 0 };
    for (let i = 0; i < 9; i++) {
      velocity = approachVelocity(velocity, { x: 0, y: 0 }, MAX, ACCEL, DECEL, 0.01);
    }
    expect(velocity.x).toBe(0);
  });

  it('diagonal nao e mais rapida que reta', () => {
    const target = { x: MAX * Math.SQRT1_2, y: MAX * Math.SQRT1_2 };
    let velocity = { x: 0, y: 0 };
    for (let i = 0; i < 30; i++) {
      velocity = approachVelocity(velocity, target, MAX, ACCEL, DECEL, 0.01);
    }
    expect(length(velocity)).toBeCloseTo(MAX, 5);
  });

  it('nao ultrapassa o alvo', () => {
    const velocity = approachVelocity({ x: 30, y: 0 }, { x: 20, y: 0 }, MAX, ACCEL, DECEL, 0.01);
    expect(velocity.x).toBeGreaterThanOrEqual(20);
    expect(velocity.x).toBeLessThanOrEqual(30);
  });
});
