import type { DayPhase } from '../core/game-clock';
import type { EnemyKind } from './enemies';
import { TUNING } from './tuning';

export interface ThreatModifiers {
  spawnInterval: number;
  maxAlive: number;
  speed: number;
  damage: number;
  label: string;
}

export const PHASE_MODIFIERS: Record<DayPhase, ThreatModifiers> = {
  day: { spawnInterval: Infinity, maxAlive: 0, speed: 0.7, damage: 0.6, label: 'Dia' },
  dusk: { spawnInterval: Infinity, maxAlive: 0, speed: 0.85, damage: 0.8, label: 'Entardecer' },
  night: { spawnInterval: 6, maxAlive: 16, speed: 1, damage: 1, label: 'Noite' },
  dawn: { spawnInterval: 10, maxAlive: 8, speed: 0.85, damage: 0.85, label: 'Amanhecer' },
};

export interface WaveDef {
  at: number;
  count: number;
  kinds: readonly EnemyKind[];
}

export const WAVE_SCHEDULE: readonly WaveDef[] = [
  { at: 6, count: 2, kinds: ['small', 'small'] },
  { at: 26, count: 3, kinds: ['small', 'small', 'base'] },
  { at: 48, count: 3, kinds: ['small', 'base', 'base'] },
  { at: 72, count: 4, kinds: ['small', 'base', 'base', 'axe'] },
  { at: 98, count: 4, kinds: ['small', 'small', 'base', 'axe'] },
  { at: 126, count: 5, kinds: ['small', 'base', 'base', 'axe', 'axe'] },
  { at: 156, count: 5, kinds: ['small', 'small', 'base', 'axe', 'axe'] },
  { at: 188, count: 6, kinds: ['small', 'base', 'base', 'axe', 'axe', 'axe'] },
  { at: 222, count: 6, kinds: ['base', 'base', 'axe', 'axe', 'axe', 'axe'] },
  { at: 252, count: 7, kinds: ['small', 'base', 'axe', 'axe', 'axe', 'axe', 'big'] },
];

export const STARTING_INVENTORY = {
  ammo: 14,
  bandages: 2,
  food: 1,
  wood: 2,
} as const;

export const PLAYER_CONFIG = {
  maxHealth: 100,
  speed: TUNING.player.maxSpeed,
  radius: 7,
  interactRadius: 14,
  invulnerability: 0.7,
} as const;

export const HUNGER_CONFIG = {
  max: 100,
  drainPerSecond: 100 / 360,
  starvationDamage: 2,
  starvationInterval: 1,
  foodRestore: 45,
  foodHeal: 18,
} as const;
