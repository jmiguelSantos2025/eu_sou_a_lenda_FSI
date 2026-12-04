export type EnemyKind = 'small' | 'base' | 'axe';

export interface EnemyDef {
  kind: EnemyKind;
  name: string;
  maxHealth: number;
  speed: number;
  damage: number;
  radius: number;
  attackRange: number;
  attackCooldown: number;
  windup: number;
  wakeRadius: number;
  color: string;
  accent: string;
  scale: number;
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  small: {
    kind: 'small',
    name: 'Vampiro pequeno',
    maxHealth: 40,
    speed: 46,
    damage: 7,
    radius: 7,
    attackRange: 14,
    attackCooldown: 0.9,
    windup: 0.18,
    wakeRadius: 42,
    color: '#8d9b6a',
    accent: '#c9d69a',
    scale: 0.8,
  },
  base: {
    kind: 'base',
    name: 'Vampiro',
    maxHealth: 75,
    speed: 38,
    damage: 12,
    radius: 8,
    attackRange: 15,
    attackCooldown: 1.1,
    windup: 0.22,
    wakeRadius: 52,
    color: '#9a8f7a',
    accent: '#d8cdb0',
    scale: 1,
  },
  axe: {
    kind: 'axe',
    name: 'Vampiro com machado',
    maxHealth: 120,
    speed: 30,
    damage: 22,
    radius: 9,
    attackRange: 18,
    attackCooldown: 1.4,
    windup: 0.32,
    wakeRadius: 58,
    color: '#7a6b62',
    accent: '#b8a58f',
    scale: 1.15,
  },
};

export const ENEMY_ORDER: readonly EnemyKind[] = ['small', 'base', 'axe'];
