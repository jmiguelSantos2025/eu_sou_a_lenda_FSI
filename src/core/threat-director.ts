import type { EventBus } from './event-bus';
import type { GameEvents } from './events';
import type { DayPhase, GameClock } from './game-clock';
import {
  PHASE_MODIFIERS,
  WAVE_SCHEDULE,
  type ThreatModifiers,
  type WaveDef,
} from '../data/difficulty';

export class ThreatDirector {
  private nightElapsed = 0;
  private waveIndex = 0;
  private phase: DayPhase = 'day';
  private readonly unsubscribe: () => void;

  constructor(
    private readonly bus: EventBus<GameEvents>,
    private readonly clock: GameClock,
    private readonly schedule: readonly WaveDef[] = WAVE_SCHEDULE,
  ) {
    this.unsubscribe = bus.on('clock:phase', ({ phase }) => {
      this.phase = phase;
      if (phase === 'night') {
        this.nightElapsed = 0;
        this.waveIndex = 0;
      }
      this.bus.emit('threat:modifiers', this.modifiers);
    });
    this.bus.emit('threat:modifiers', this.modifiers);
  }

  get modifiers(): ThreatModifiers {
    return PHASE_MODIFIERS[this.phase];
  }

  get currentPhase(): DayPhase {
    return this.phase;
  }

  get wavesEmitted(): number {
    return this.waveIndex;
  }

  update(dt: number): void {
    if (dt <= 0) return;
    if (this.clock.phase !== 'night') return;
    this.nightElapsed += dt;
    while (this.waveIndex < this.schedule.length) {
      const wave = this.schedule[this.waveIndex];
      if (!wave || this.nightElapsed < wave.at) break;
      this.bus.emit('threat:wave', {
        index: this.waveIndex,
        count: wave.count,
        kinds: wave.kinds,
        modifiers: this.modifiers,
      });
      this.waveIndex++;
    }
  }

  dispose(): void {
    this.unsubscribe();
  }
}
