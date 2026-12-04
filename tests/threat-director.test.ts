import { describe, expect, it, vi } from 'vitest';
import { EventBus } from '../src/core/event-bus';
import type { GameEvents } from '../src/core/events';
import { GameClock, type GameClockConfig } from '../src/core/game-clock';
import { ThreatDirector } from '../src/core/threat-director';
import { PHASE_MODIFIERS, type WaveDef } from '../src/data/difficulty';

const config: GameClockConfig = { daySeconds: 1, duskSeconds: 1, nightSeconds: 12, dawnSeconds: 1 };

function wire() {
  const bus = new EventBus<GameEvents>();
  const clock = new GameClock(
    config,
    (phase, previous) => bus.emit('clock:phase', { phase, previous }),
    (time) => bus.emit('clock:hour', time),
    () => bus.emit('clock:dawn', { elapsed: clock.elapsed }),
  );
  const director = new ThreatDirector(bus, clock);
  return { bus, clock, director };
}

describe('ThreatDirector', () => {
  it('emite modificadores por fase', () => {
    const { bus, clock, director } = wire();
    expect(director.modifiers.label).toBe('Dia');
    const seen = vi.fn();
    bus.on('threat:modifiers', seen);
    for (let i = 0; i < 25; i++) clock.update(0.1);
    const labels = seen.mock.calls.map((call) => (call[0] as { label: string }).label);
    expect(labels).toContain('Entardecer');
    expect(labels).toContain('Noite');
  });

  it('emite ondas somente de noite, na ordem do schedule', () => {
    const schedule: WaveDef[] = [
      { at: 1, count: 2, kinds: ['small', 'small'] },
      { at: 3, count: 3, kinds: ['base', 'base', 'axe'] },
    ];
    const bus = new EventBus<GameEvents>();
    const clock = new GameClock(
      config,
      (phase, previous) => bus.emit('clock:phase', { phase, previous }),
      () => undefined,
      () => undefined,
    );
    const director = new ThreatDirector(bus, clock, schedule);
    const waves: number[] = [];
    bus.on('threat:wave', (wave) => waves.push(wave.count));
    for (let i = 0; i < 80; i++) {
      clock.update(0.1);
      director.update(0.1);
    }
    expect(waves).toEqual([2, 3]);
    expect(director.wavesEmitted).toBe(2);
  });

  it('não spawna durante o dia', () => {
    const { bus, clock, director } = wire();
    const wave = vi.fn();
    bus.on('threat:wave', wave);
    for (let i = 0; i < 9; i++) {
      clock.update(0.1);
      director.update(0.1);
    }
    expect(clock.phase).toBe('day');
    expect(wave).not.toHaveBeenCalled();
    expect(director.modifiers).toEqual(PHASE_MODIFIERS.day);
  });
});
