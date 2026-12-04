import type { DayPhase } from './game-clock';

export function darknessAlpha(phase: DayPhase, phaseProgress: number): number {
  const progress = Math.max(0, Math.min(1, phaseProgress));
  if (phase === 'day') return 0;
  if (phase === 'dusk') return 0.42 * progress;
  if (phase === 'night') return 0.76 + 0.05 * progress;
  return 0.81 * (1 - progress);
}
