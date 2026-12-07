import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_CLOCK_CONFIG,
  GameClock,
  phaseAt,
  timeOfDayAt,
  type DayPhase,
  type GameClockConfig,
} from '../src/core/game-clock';

const tiny: GameClockConfig = { daySeconds: 2, duskSeconds: 1, nightSeconds: 4, dawnSeconds: 1 };

describe('GameClock', () => {
  it('fases nos limites corretos', () => {
    expect(phaseAt(0, tiny)).toBe('day');
    expect(phaseAt(1.999, tiny)).toBe('day');
    expect(phaseAt(2, tiny)).toBe('dusk');
    expect(phaseAt(3, tiny)).toBe('night');
    expect(phaseAt(6.999, tiny)).toBe('night');
    expect(phaseAt(7, tiny)).toBe('dawn');
  });

  it('emite mudança de fase, hora e amanhecer', () => {
    const phases: DayPhase[] = [];
    const hours: number[] = [];
    const dawn = vi.fn();
    const clock = new GameClock(
      tiny,
      (phase) => phases.push(phase),
      (time) => hours.push(time.hour),
      dawn,
    );
    for (let i = 0; i < 100; i++) clock.update(0.1);
    expect(phases).toEqual(['dusk', 'night', 'dawn']);
    expect(dawn).toHaveBeenCalledTimes(1);
    expect(hours.length).toBeGreaterThan(0);
    expect(clock.isFinished).toBe(true);
  });

  it('não passa do total e é idempotente após o fim', () => {
    const clock = new GameClock(tiny);
    clock.update(100);
    expect(clock.elapsed).toBe(8);
    expect(clock.isFinished).toBe(true);
    clock.update(5);
    expect(clock.elapsed).toBe(8);
  });

  it('calcula hora do dia de forma plausível', () => {
    expect(timeOfDayAt(0, DEFAULT_CLOCK_CONFIG)).toEqual({ hour: 6, minute: 0 });
    const noon = timeOfDayAt(DEFAULT_CLOCK_CONFIG.daySeconds / 2, DEFAULT_CLOCK_CONFIG);
    expect(noon.hour).toBe(12);
    const dusk = timeOfDayAt(DEFAULT_CLOCK_CONFIG.daySeconds, DEFAULT_CLOCK_CONFIG);
    expect(dusk.hour).toBe(18);
  });

  it('nightProgress vai de 0 a 1', () => {
    const clock = new GameClock(tiny);
    clock.update(2.5);
    expect(clock.nightProgress).toBe(0);
    clock.update(2.5);
    expect(clock.nightProgress).toBeCloseTo(0.5, 5);
    clock.update(2);
    expect(clock.nightProgress).toBe(1);
  });
});
