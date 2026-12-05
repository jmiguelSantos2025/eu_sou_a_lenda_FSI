import { Actor, CollisionType, Vector } from 'excalibur';
import { Health } from '../components/health';
import { StateMachine } from '../components/state-machine';
import { findPath, type GridPoint } from '../core/astar';
import type { EventBus } from '../core/event-bus';
import type { GameEvents } from '../core/events';
import { distance, normalize, type Vec2 } from '../core/math';
import { hearsNoise, type NoiseEvent } from '../core/noise';
import { MAP_COLS, MAP_ROWS, TILE_SIZE } from '../data/config';
import { ENEMIES, type EnemyDef, type EnemyKind } from '../data/enemies';
import { scaledDamage } from '../systems/combat';
import { moveCircle, type TileBounds } from '../systems/collision';
import { applyKnockback } from '../systems/combat';
import { enemyGraphic } from '../graphics/sprites';
import { AnimationController } from './animation';

export type EnemyState = 'sleeping' | 'alerted' | 'chase' | 'attack' | 'hurt' | 'dead';

export interface BarricadeTarget {
  tile: GridPoint;
  pos: Vec2;
}

export interface EnemyContext {
  playerPos: Vec2;
  playerRadius: number;
  playerAlive: boolean;
  passable: (tx: number, ty: number, ignoreBarricades?: boolean) => boolean;
  bounds?: TileBounds;
  findBarricade: (from: Vec2) => BarricadeTarget | null;
  damageBarricade: (tile: GridPoint, amount: number) => void;
  attackPlayer: (enemy: Enemy, damage: number) => void;
  isNight: boolean;
}

interface Modifiers {
  speed: number;
  damage: number;
}

export class Enemy extends Actor {
  readonly def: EnemyDef;
  readonly health: Health;
  readonly radius: number;
  readonly state: StateMachine<Enemy, EnemyState>;
  readonly animation = new AnimationController();
  readonly speed: number;
  readonly attackDamage: number;

  private path: GridPoint[] = [];
  private pathTimer = 0;
  private lastPlayerTile: GridPoint | null = null;
  private attackCooldown = 0;
  private windup = 0;
  private recover = 0;
  private struck = false;
  private attackKind: 'player' | 'barricade' | null = null;
  private attackTile: GridPoint | null = null;
  private hurtTimer = 0;
  private deadTimer = 0;
  private timeAlive = 0;
  private visualKey = '';
  private velocityValue: Vec2 = { x: 0, y: 0 };
  private facing: Vec2 = { x: 0, y: 1 };
  private knockback: Vec2 = { x: 0, y: 0 };
  private barricadeBlocked = false;

  constructor(
    pos: Vec2,
    public readonly kind: EnemyKind,
    modifiers: Modifiers,
    private readonly bus: EventBus<GameEvents>,
    awake = false,
  ) {
    super({
      pos: new Vector(pos.x, pos.y),
      z: pos.y,
      collisionType: CollisionType.PreventCollision,
    });
    this.def = ENEMIES[kind];
    this.health = new Health(this.def.maxHealth);
    this.radius = this.def.radius;
    this.speed = this.def.speed * modifiers.speed;
    this.attackDamage = scaledDamage(this.def.damage, modifiers.damage);
    this.state = new StateMachine<Enemy, EnemyState>(awake ? 'chase' : 'sleeping', {}, this);
    this.scale = new Vector(this.def.scale, this.def.scale);
    this.finish(0, true);
  }

  get isDead(): boolean {
    return this.health.isDead;
  }

  get isAsleep(): boolean {
    return this.state.current === 'sleeping';
  }

  get readyToRemove(): boolean {
    return this.state.current === 'dead' && this.deadTimer > 0.7;
  }

  get animationFrame(): number {
    return this.animation.snapshot.frame;
  }

  get facingDir(): Vec2 {
    return this.facing;
  }

  hear(noise: NoiseEvent): void {
    if (!this.isAsleep) return;
    if (hearsNoise({ x: this.pos.x, y: this.pos.y }, this.def.wakeRadius, noise)) this.wake();
  }

  wake(): void {
    if (!this.isAsleep) return;
    this.state.transition('alerted');
    this.recover = 0.35;
    this.path = [];
    this.pathTimer = 0;
  }

  takeDamage(amount: number, from: Vec2, knockbackStrength: number): number {
    if (this.isDead) return 0;
    const multiplier = this.isAsleep ? 1.5 : 1;
    const applied = this.health.damage(Math.round(amount * multiplier));
    if (applied <= 0) return 0;
    this.hurtTimer = 0.2;
    this.knockback = applyKnockback(
      { x: this.pos.x, y: this.pos.y },
      from,
      knockbackStrength,
    );
    if (this.health.isDead) {
      this.die();
    } else {
      this.state.transition('hurt');
    }
    this.finish(0, true);
    return applied;
  }

  tick(dt: number, ctx: EnemyContext): void {
    this.timeAlive += dt;
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.velocityValue = { x: 0, y: 0 };

    if (this.state.current === 'dead') {
      this.deadTimer += dt;
      this.graphics.opacity = Math.max(0, 1 - this.deadTimer / 0.7);
      this.finish(dt);
      return;
    }

    if (this.hurtTimer > 0) {
      this.hurtTimer -= dt;
      if (this.knockback.x !== 0 || this.knockback.y !== 0) {
        const beforeX = this.pos.x;
        const beforeY = this.pos.y;
        const result = moveCircle(
          { x: this.pos.x, y: this.pos.y },
          { x: this.knockback.x * dt * 6, y: this.knockback.y * dt * 6 },
          this.radius,
          TILE_SIZE,
          (tx, ty) => ctx.passable(tx, ty),
          ctx.bounds,
        );
        this.pos.x = result.pos.x;
        this.pos.y = result.pos.y;
        this.velocityValue = {
          x: (this.pos.x - beforeX) / Math.max(dt, 0.0001),
          y: (this.pos.y - beforeY) / Math.max(dt, 0.0001),
        };
        this.knockback = {
          x: this.knockback.x * Math.max(0, 1 - dt * 8),
          y: this.knockback.y * Math.max(0, 1 - dt * 8),
        };
      }
      if (this.hurtTimer <= 0) {
        this.state.transition('chase');
        this.pathTimer = 0;
      }
      this.finish(dt);
      return;
    }

    if (this.state.current === 'sleeping') {
      this.graphics.opacity = 0.8 + Math.sin(this.timeAlive * 3) * 0.08;
      if (ctx.isNight) {
        this.wake();
      } else if (
        ctx.playerAlive &&
        distance({ x: this.pos.x, y: this.pos.y }, ctx.playerPos) <= this.def.wakeRadius
      ) {
        this.wake();
      }
      this.finish(dt);
      return;
    }

    this.graphics.opacity = 1;

    if (this.state.current === 'alerted') {
      this.recover -= dt;
      if (this.recover <= 0) this.state.transition('chase');
      this.finish(dt);
      return;
    }

    if (this.state.current === 'attack') {
      this.handleAttack(dt, ctx);
      this.finish(dt);
      return;
    }

    if (this.state.current === 'chase') {
      if (!ctx.playerAlive) {
        this.state.transition('alerted');
        this.recover = 1;
        return;
      }
      const toPlayer = distance({ x: this.pos.x, y: this.pos.y }, ctx.playerPos);
      if (toPlayer <= this.def.attackRange + ctx.playerRadius + 2) {
        this.facing = normalize({ x: ctx.playerPos.x - this.pos.x, y: ctx.playerPos.y - this.pos.y });
        if (this.startAttack('player')) return;
      }
      if (this.barricadeBlocked) {
        const barricade = ctx.findBarricade({ x: this.pos.x, y: this.pos.y });
        if (barricade) {
          const barricadeDist = distance({ x: this.pos.x, y: this.pos.y }, barricade.pos);
          if (barricadeDist <= this.def.attackRange + 10) {
            this.facing = normalize({
              x: barricade.pos.x - this.pos.x,
              y: barricade.pos.y - this.pos.y,
            });
            if (this.startAttack('barricade', barricade.tile)) return;
          }
        }
      }
      this.moveAlongPath(dt, ctx);
    }

    this.finish(dt);
  }

  private startAttack(kind: 'player' | 'barricade', tile?: GridPoint): boolean {
    if (this.attackCooldown > 0) return false;
    this.state.transition('attack');
    this.attackKind = kind;
    this.attackTile = tile ?? null;
    this.windup = this.def.windup;
    this.recover = 0.28;
    this.struck = false;
    this.attackCooldown = this.def.attackCooldown;
    return true;
  }

  private handleAttack(dt: number, ctx: EnemyContext): void {
    if (!this.struck) {
      this.windup -= dt;
      if (this.windup <= 0) {
        this.struck = true;
        if (this.attackKind === 'player') {
          const dist = distance({ x: this.pos.x, y: this.pos.y }, ctx.playerPos);
          if (dist <= this.def.attackRange + ctx.playerRadius + 4) {
            ctx.attackPlayer(this, this.attackDamage);
          }
        } else if (this.attackKind === 'barricade' && this.attackTile) {
          const target = ctx.findBarricade({ x: this.pos.x, y: this.pos.y });
          if (target && target.tile.x === this.attackTile.x && target.tile.y === this.attackTile.y) {
            ctx.damageBarricade(this.attackTile, this.attackDamage * 1.5);
          }
        }
      }
    } else {
      this.recover -= dt;
      if (this.recover <= 0) {
        this.attackKind = null;
        this.attackTile = null;
        this.state.transition('chase');
        this.pathTimer = 0;
      }
    }
  }

  private moveAlongPath(dt: number, ctx: EnemyContext): void {
    this.pathTimer -= dt;
    const playerTile = {
      x: Math.floor(ctx.playerPos.x / TILE_SIZE),
      y: Math.floor(ctx.playerPos.y / TILE_SIZE),
    };
    const playerMoved =
      !this.lastPlayerTile ||
      this.lastPlayerTile.x !== playerTile.x ||
      this.lastPlayerTile.y !== playerTile.y;
    if (this.pathTimer <= 0 || this.path.length === 0 || playerMoved) {
      this.recomputePath(ctx, playerTile);
      this.pathTimer = 0.55;
      this.lastPlayerTile = playerTile;
    }

    if (this.path.length === 0) return;
    const beforeX = this.pos.x;
    const beforeY = this.pos.y;
    const waypoint = this.path[0] as GridPoint;
    const target = {
      x: waypoint.x * TILE_SIZE + TILE_SIZE / 2,
      y: waypoint.y * TILE_SIZE + TILE_SIZE / 2,
    };
    const offset = { x: target.x - this.pos.x, y: target.y - this.pos.y };
    const dist = Math.hypot(offset.x, offset.y);
    const step = Math.min(this.speed * dt, dist);
    if (dist > 0.0001) this.facing = normalize(offset);
    const move = dist > 0.0001 ? normalize(offset) : { x: 0, y: 0 };
    const result = moveCircle(
      { x: this.pos.x, y: this.pos.y },
      { x: move.x * step, y: move.y * step },
      this.radius,
      TILE_SIZE,
      (tx, ty) => ctx.passable(tx, ty),
      ctx.bounds,
    );
    this.pos.x = result.pos.x;
    this.pos.y = result.pos.y;
    this.velocityValue = {
      x: (this.pos.x - beforeX) / Math.max(dt, 0.0001),
      y: (this.pos.y - beforeY) / Math.max(dt, 0.0001),
    };
    if (result.blockedX || result.blockedY) {
      this.path = [];
      this.pathTimer = 0;
    } else if (dist <= step + 0.0001) {
      this.path.shift();
    }
  }

  private recomputePath(ctx: EnemyContext, playerTile: GridPoint): void {
    const start = {
      x: Math.floor(this.pos.x / TILE_SIZE),
      y: Math.floor(this.pos.y / TILE_SIZE),
    };
    const direct = findPath(
      start,
      playerTile,
      (tx, ty) => ctx.passable(tx, ty),
      MAP_COLS,
      MAP_ROWS,
    );
    if (direct) {
      this.path = direct;
      this.barricadeBlocked = false;
      return;
    }
    const barricade = ctx.findBarricade({ x: this.pos.x, y: this.pos.y });
    if (!barricade) {
      this.path = [];
      this.barricadeBlocked = false;
      return;
    }
    this.barricadeBlocked = true;
    const toBarricade = findPath(
      start,
      barricade.tile,
      (tx, ty) => ctx.passable(tx, ty, true),
      MAP_COLS,
      MAP_ROWS,
    );
    this.path = toBarricade ?? [];
  }

  private die(): void {
    this.state.transition('dead');
    this.deadTimer = 0;
    this.bus.emit('enemy:died', {
      kind: this.kind,
      pos: { x: this.pos.x, y: this.pos.y },
    });
  }

  private finish(dt: number, force = false): void {
    this.animation.update(dt, {
      state: this.state.current,
      velocity: this.velocityValue,
      facing: this.facing,
      maxSpeed: this.speed,
      attacking: this.state.current === 'attack',
      sleeping: this.state.current === 'sleeping',
    });
    this.z = this.pos.y;
    this.refreshVisual(force);
  }

  private refreshVisual(force = false): void {
    const anim = this.animation.snapshot;
    const hurt = this.hurtTimer > 0;
    const key = `${anim.state}|${anim.dir}|${anim.flipX}|${anim.frame}|${hurt}`;
    if (!force && key === this.visualKey) return;
    this.visualKey = key;
    this.graphics.use(
      enemyGraphic(
        this.kind,
        anim.dir,
        anim.flipX,
        anim.frame,
        anim.state === 'sleeping',
        hurt,
      ),
    );
  }
}
