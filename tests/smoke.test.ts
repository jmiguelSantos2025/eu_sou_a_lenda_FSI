import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/event-bus';
import type { GameEvents } from '../src/core/events';
import { DEFAULT_CLOCK_CONFIG, GameClock, type DayPhase } from '../src/core/game-clock';
import { ThreatDirector } from '../src/core/threat-director';
import { WAVE_SCHEDULE } from '../src/data/difficulty';
import { DISTRICT, isPlayerPassableTile, tileAt } from '../src/data/map/district';
import { findPath } from '../src/core/astar';

describe('smoke headless', () => {
  it('simula uma partida completa sem engine e sem assets', () => {
    const bus = new EventBus<GameEvents>();
    const phases: DayPhase[] = [];
    const clock = new GameClock(
      DEFAULT_CLOCK_CONFIG,
      (phase, previous) => {
        phases.push(phase);
        bus.emit('clock:phase', { phase, previous });
      },
      (time) => bus.emit('clock:hour', time),
      () => bus.emit('clock:dawn', { elapsed: clock.elapsed }),
    );
    const director = new ThreatDirector(bus, clock);
    let waves = 0;
    bus.on('threat:wave', () => waves++);

    for (let i = 0; i < 6000; i++) {
      clock.update(0.1);
      director.update(0.1);
    }

    expect(clock.isFinished).toBe(true);
    expect(phases).toEqual(['dusk', 'night', 'dawn']);
    expect(waves).toBe(WAVE_SCHEDULE.length);
    expect(director.wavesEmitted).toBe(WAVE_SCHEDULE.length);
    director.dispose();
  });

  it('mapa tem caminho do spawn a cada ninho e item', () => {
    const passable = (x: number, y: number): boolean =>
      isPlayerPassableTile(tileAt(DISTRICT, x, y));
    const spawn = DISTRICT.playerSpawn;
    for (const nest of DISTRICT.nests) {
      expect(findPath(spawn, nest, passable, DISTRICT.cols, DISTRICT.rows)).not.toBeNull();
    }
    for (const item of DISTRICT.itemSpawns) {
      expect(findPath(spawn, item, passable, DISTRICT.cols, DISTRICT.rows)).not.toBeNull();
    }
  });
});
