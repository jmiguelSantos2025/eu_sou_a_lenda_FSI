export type DayPhase = 'day' | 'dusk' | 'night' | 'dawn';

export interface GameClockConfig {
  daySeconds: number;
  duskSeconds: number;
  nightSeconds: number;
  dawnSeconds: number;
}

export const DEFAULT_CLOCK_CONFIG: GameClockConfig = {
  daySeconds: 240,
  duskSeconds: 30,
  nightSeconds: 270,
  dawnSeconds: 30,
};

export interface TimeOfDay {
  hour: number;
  minute: number;
}

const PHASE_ORDER: DayPhase[] = ['day', 'dusk', 'night', 'dawn'];

export function phaseAt(elapsed: number, config: GameClockConfig): DayPhase {
  const dusk = config.daySeconds;
  const night = dusk + config.duskSeconds;
  const dawn = night + config.nightSeconds;
  if (elapsed < dusk) return 'day';
  if (elapsed < night) return 'dusk';
  if (elapsed < dawn) return 'night';
  return 'dawn';
}

export function timeOfDayAt(elapsed: number, config: GameClockConfig): TimeOfDay {
  const phase = phaseAt(elapsed, config);
  const dayEnd = config.daySeconds;
  const duskEnd = dayEnd + config.duskSeconds;
  const nightEnd = duskEnd + config.nightSeconds;
  let minutes: number;
  if (phase === 'day') {
    minutes = 360 + (elapsed / Math.max(1, config.daySeconds)) * 720;
  } else if (phase === 'dusk') {
    minutes = 1080 + ((elapsed - dayEnd) / Math.max(1, config.duskSeconds)) * 60;
  } else if (phase === 'night') {
    minutes = 1140 + ((elapsed - duskEnd) / Math.max(1, config.nightSeconds)) * 600;
  } else {
    minutes = 300 + ((elapsed - nightEnd) / Math.max(1, config.dawnSeconds)) * 60;
  }
  const wrapped = ((minutes % 1440) + 1440) % 1440;
  return { hour: Math.floor(wrapped / 60), minute: Math.floor(wrapped % 60) };
}

export interface ClockSnapshot {
  elapsed: number;
  phase: DayPhase;
  time: TimeOfDay;
  nightProgress: number;
  totalSeconds: number;
}

export class GameClock {
  elapsed = 0;
  phase: DayPhase = 'day';
  private lastEmittedHour = -1;
  private dawnEmitted = false;

  constructor(
    public readonly config: GameClockConfig = DEFAULT_CLOCK_CONFIG,
    private readonly onPhase?: (phase: DayPhase, previous: DayPhase) => void,
    private readonly onHour?: (time: TimeOfDay) => void,
    private readonly onDawn?: () => void,
  ) {}

  get totalSeconds(): number {
    return (
      this.config.daySeconds +
      this.config.duskSeconds +
      this.config.nightSeconds +
      this.config.dawnSeconds
    );
  }

  get nightStart(): number {
    return this.config.daySeconds + this.config.duskSeconds;
  }

  get nightProgress(): number {
    if (this.elapsed <= this.nightStart) return 0;
    return Math.min(1, (this.elapsed - this.nightStart) / Math.max(1, this.config.nightSeconds));
  }

  get phaseProgress(): number {
    const { daySeconds, duskSeconds, nightSeconds } = this.config;
    let progress: number;
    if (this.phase === 'day') progress = this.elapsed / Math.max(1, daySeconds);
    else if (this.phase === 'dusk')
      progress = (this.elapsed - daySeconds) / Math.max(1, duskSeconds);
    else if (this.phase === 'night')
      progress = (this.elapsed - daySeconds - duskSeconds) / Math.max(1, nightSeconds);
    else
      progress =
        (this.elapsed - daySeconds - duskSeconds - nightSeconds) /
        Math.max(1, this.config.dawnSeconds);
    return Math.max(0, Math.min(1, progress));
  }

  get isNight(): boolean {
    return this.phase === 'night';
  }

  get isFinished(): boolean {
    return this.elapsed >= this.totalSeconds;
  }

  get time(): TimeOfDay {
    return timeOfDayAt(this.elapsed, this.config);
  }

  update(dt: number): void {
    if (dt <= 0) return;
    this.elapsed = Math.min(this.totalSeconds, this.elapsed + dt);
    const nextPhase = phaseAt(this.elapsed, this.config);
    if (nextPhase !== this.phase) {
      const previous = this.phase;
      this.phase = nextPhase;
      this.onPhase?.(nextPhase, previous);
    }
    if (this.phase === 'dawn' && !this.dawnEmitted) {
      this.dawnEmitted = true;
      this.onDawn?.();
    }
    const time = this.time;
    if (time.hour !== this.lastEmittedHour) {
      this.lastEmittedHour = time.hour;
      this.onHour?.(time);
    }
  }

  reset(): void {
    this.elapsed = 0;
    this.phase = 'day';
    this.lastEmittedHour = -1;
    this.dawnEmitted = false;
  }

  snapshot(): ClockSnapshot {
    return {
      elapsed: this.elapsed,
      phase: this.phase,
      time: this.time,
      nightProgress: this.nightProgress,
      totalSeconds: this.totalSeconds,
    };
  }

  static phaseOrder(): readonly DayPhase[] {
    return PHASE_ORDER;
  }
}
