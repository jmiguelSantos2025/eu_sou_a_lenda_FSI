import { describe, expect, it } from 'vitest';
import { EventBus } from '../src/core/event-bus';
import type { GameEvents } from '../src/core/events';
import { DEFAULT_CLOCK_CONFIG, GameClock } from '../src/core/game-clock';
import { ThreatDirector } from '../src/core/threat-director';
import { Rng } from '../src/core/rng';
import {
  PHASE_MODIFIERS,
  PLAYER_CONFIG,
  STARTING_INVENTORY,
} from '../src/data/difficulty';
import { ENEMIES, type EnemyKind } from '../src/data/enemies';
import { ITEMS, ITEM_ORDER } from '../src/data/items';
import { WEAPONS } from '../src/data/weapons';

interface SimEnemy {
  kind: EnemyKind;
  hp: number;
  arrival: number;
  attackTimer: number;
}

interface Result {
  victory: boolean;
  health: number;
  barricadesLost: number;
  kills: number;
  ammo: number;
  bandages: number;
  food: number;
}

const DT = 0.1;
const TRAVEL = 9;

function simulate(seed = 20261125): Result {
  const bus = new EventBus<GameEvents>();
  const clock = new GameClock(DEFAULT_CLOCK_CONFIG, (phase, previous) =>
    bus.emit('clock:phase', { phase, previous }),
  );
  const director = new ThreatDirector(bus, clock);
  const rng = new Rng(seed);
  const pending: SimEnemy[] = [];
  const active: SimEnemy[] = [];

  let health: number = PLAYER_CONFIG.maxHealth;
  let ammo: number = STARTING_INVENTORY.ammo;
  let bandages: number = STARTING_INVENTORY.bandages;
  let food: number = STARTING_INVENTORY.food;
  let wood: number = STARTING_INVENTORY.wood;
  let barricadeHp: number[] = [];
  let barricadesLost = 0;
  let kills = 0;
  let attackTimer = 0;
  let invulnTimer = 0;
  let spawnTimer = 3;
  let built = false;

  bus.on('threat:wave', (wave) => {
    for (const kind of wave.kinds) {
      pending.push(spawn(kind, rng));
    }
  });

  const spawn = (kind: EnemyKind, random: Rng): SimEnemy => {
    const def = ENEMIES[kind];
    return {
      kind,
      hp: def.maxHealth,
      arrival: TRAVEL + random.range(0, 5),
      attackTimer: def.windup,
    };
  };

  const aliveCount = (): number => active.length + pending.length;
  const currentModifiers = () => PHASE_MODIFIERS[clock.phase];

  const buildBarricades = (): void => {
    if (built || clock.phase !== 'dusk') return;
    built = true;
    const count = Math.min(4, wood);
    wood -= count;
    barricadeHp = Array.from({ length: count }, () => 120);
  };

  const maybeBuildDuringNight = (): void => {
    if (clock.phase !== 'night' || active.length > 3) return;
    if (wood < 1 || barricadeHp.length >= 4) return;
    wood -= 1;
    barricadeHp.push(120);
  };

  const drop = (): void => {
    if (!rng.chance(0.4)) return;
    const kind = rng.pick(ITEM_ORDER);
    const amount = ITEMS[kind].amount;
    if (kind === 'ammo') ammo += amount;
    else if (kind === 'bandage') bandages += amount;
    else if (kind === 'food') food += amount;
    else wood += amount;
  };

  const heal = (): void => {
    if (health <= 50 && bandages > 0) {
      bandages--;
      health = Math.min(PLAYER_CONFIG.maxHealth, health + 35);
    } else if (health <= 30 && food > 0) {
      food--;
      health = Math.min(PLAYER_CONFIG.maxHealth, health + 18);
    }
  };

  const playerAttack = (dt: number): void => {
    attackTimer = Math.max(0, attackTimer - dt);
    if (attackTimer > 0 || active.length === 0) return;
    const target = active.reduce((best, enemy) => (enemy.hp < best.hp ? enemy : best), active[0]!);
    const usePistol = ammo > 0 && target.hp > 40 && target.kind !== 'small';
    const weapon = usePistol ? WEAPONS.pistol : WEAPONS.bat;
    if (usePistol) ammo--;
    target.hp -= weapon.damage;
    attackTimer = weapon.cooldown;
    if (target.hp <= 0) {
      const index = active.indexOf(target);
      if (index >= 0) active.splice(index, 1);
      kills++;
      drop();
    }
  };

  const enemyAttack = (dt: number): void => {
    const modifiers = currentModifiers();
    const slots = barricadeHp.length > 0 ? 4 : 1;
    const attackers = active.slice(0, slots);
    for (const enemy of attackers) {
      enemy.attackTimer -= dt;
      if (enemy.attackTimer > 0) continue;
      const def = ENEMIES[enemy.kind];
      const damage = Math.max(1, Math.round(def.damage * modifiers.damage));
      if (barricadeHp.length > 0) {
        barricadeHp[0] = (barricadeHp[0] ?? 0) - damage * 1.5;
        if ((barricadeHp[0] ?? 0) <= 0) {
          barricadeHp.shift();
          barricadesLost++;
        }
      } else if (invulnTimer <= 0 && rng.chance(0.5)) {
        health -= damage;
        invulnTimer = PLAYER_CONFIG.invulnerability;
      }
      enemy.attackTimer = def.attackCooldown;
      if (health <= 0) return;
    }
  };

  const trickle = (dt: number): void => {
    if (clock.phase !== 'night' && clock.phase !== 'dawn') return;
    if (aliveCount() >= currentModifiers().maxAlive) return;
    spawnTimer -= dt;
    if (spawnTimer > 0) return;
    const progress = clock.nightProgress;
    const roll = rng.next();
    let kind: EnemyKind;
    if (progress < 0.3) kind = roll < 0.65 ? 'small' : 'base';
    else if (progress < 0.7) kind = roll < 0.4 ? 'small' : roll < 0.85 ? 'base' : 'axe';
    else kind = roll < 0.25 ? 'base' : 'axe';
    pending.push(spawn(kind, rng));
    spawnTimer = Math.max(3, currentModifiers().spawnInterval);
  };

  while (!clock.isFinished && health > 0) {
    clock.update(DT);
    director.update(DT);
    buildBarricades();
    maybeBuildDuringNight();

    for (let i = pending.length - 1; i >= 0; i--) {
      const enemy = pending[i]!;
      enemy.arrival -= DT;
      if (enemy.arrival <= 0) {
        pending.splice(i, 1);
        active.push(enemy);
      }
    }

    invulnTimer = Math.max(0, invulnTimer - DT);
    playerAttack(DT);
    enemyAttack(DT);
    heal();
    trickle(DT);
  }

  director.dispose();
  return {
    victory: health > 0 && clock.isFinished,
    health: Math.max(0, health),
    barricadesLost,
    kills,
    ammo,
    bandages,
    food,
  };
}

describe('balanceamento', () => {
  it('partida de referencia vence com 30-60% de vida e barricada destruida', () => {
    const result = simulate(20261125);
    expect(result.victory).toBe(true);
    expect(result.health).toBeGreaterThanOrEqual(30);
    expect(result.health).toBeLessThanOrEqual(60);
    expect(result.barricadesLost).toBeGreaterThanOrEqual(1);
  });

  it('vence em 10 sementes sem depender de sorte extrema', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const result = simulate(seed);
      expect(result.victory, `seed ${seed}`).toBe(true);
      expect(result.health, `seed ${seed}`).toBeGreaterThan(0);
      expect(result.barricadesLost, `seed ${seed}`).toBeGreaterThanOrEqual(1);
    }
  });
});
