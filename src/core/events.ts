import type { DayPhase } from './game-clock';
import type { Vec2 } from './math';
import type { ItemKind } from '../data/items';
import type { WeaponId } from '../data/weapons';
import type { EnemyKind } from '../data/enemies';
import type { ThreatModifiers } from '../data/difficulty';

export interface WaveRequest {
  index: number;
  count: number;
  kinds: readonly EnemyKind[];
  modifiers: ThreatModifiers;
}

export interface GameEvents {
  'clock:phase': { phase: DayPhase; previous: DayPhase };
  'clock:hour': { hour: number; minute: number };
  'clock:dawn': { elapsed: number };
  'threat:modifiers': ThreatModifiers;
  'threat:wave': WaveRequest;
  'player:hurt': { amount: number; health: number; maxHealth: number };
  'player:heal': { amount: number; health: number };
  'player:died': { elapsed: number };
  'player:attack': { pos: Vec2; weapon: WeaponId; facing: Vec2 };
  'player:noise': { pos: Vec2; radius: number };
  'enemy:died': { kind: EnemyKind; pos: Vec2 };
  'enemy:spawned': { kind: EnemyKind };
  'noise': { pos: Vec2; radius: number; source: 'player' | 'gun' };
  'barricade:built': { tile: Vec2 };
  'barricade:destroyed': { tile: Vec2 };
  'item:collected': { kind: ItemKind };
  'game:victory': { elapsed: number };
  'game:defeat': { elapsed: number };
  'message': { text: string; duration: number };
  'smoke:update': { dt: number };
}
