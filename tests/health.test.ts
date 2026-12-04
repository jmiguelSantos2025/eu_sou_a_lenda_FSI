import { describe, expect, it } from 'vitest';
import { Health } from '../src/components/health';

describe('Health', () => {
  it('aplica dano e clamp em zero', () => {
    const health = new Health(50);
    expect(health.damage(20)).toBe(20);
    expect(health.current).toBe(30);
    expect(health.damage(100)).toBe(30);
    expect(health.current).toBe(0);
    expect(health.isDead).toBe(true);
    expect(health.damage(5)).toBe(0);
  });

  it('cura até o máximo', () => {
    const health = new Health(50);
    health.damage(30);
    expect(health.heal(10)).toBe(10);
    expect(health.heal(100)).toBe(20);
    expect(health.current).toBe(50);
  });

  it('ignora valores inválidos e calcula ratio', () => {
    const health = new Health(80);
    expect(health.damage(-3)).toBe(0);
    expect(health.heal(0)).toBe(0);
    health.damage(40);
    expect(health.ratio).toBeCloseTo(0.5, 5);
  });
});
