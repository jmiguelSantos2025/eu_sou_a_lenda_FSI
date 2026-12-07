import { Actor, CollisionType, Vector } from 'excalibur';
import { Health } from '../components/health';
import { Hunger } from '../components/hunger';
import { StateMachine } from '../components/state-machine';
import type { EventBus } from '../core/event-bus';
import type { GameEvents } from '../core/events';
import { normalize, type Vec2 } from '../core/math';
import { HUNGER_CONFIG, PLAYER_CONFIG, STARTING_INVENTORY } from '../data/difficulty';
import { ITEMS, type ItemKind } from '../data/items';
import { WEAPONS, WEAPON_ORDER, type WeaponDef, type WeaponId } from '../data/weapons';
import { moveCircle, type TileBounds, type TilePassable } from '../systems/collision';
import { approachVelocity } from '../systems/movement';
import { TILE_SIZE } from '../data/config';
import { TUNING } from '../data/tuning';
import { playerGraphic } from '../graphics/sprites';
import { AnimationController } from './animation';

export type PlayerState = 'idle' | 'walk' | 'attack' | 'hurt' | 'dead';

export interface PlayerInventory {
  ammo: number;
  bandages: number;
  food: number;
  wood: number;
}

export interface ItemResult {
  ok: boolean;
  message: string;
}

export class Player extends Actor {
  readonly health = new Health(PLAYER_CONFIG.maxHealth);
  readonly hunger = new Hunger(HUNGER_CONFIG);
  readonly inventory: PlayerInventory = { ...STARTING_INVENTORY };
  readonly radius = PLAYER_CONFIG.radius;
  readonly state: StateMachine<Player, PlayerState>;
  readonly animation = new AnimationController();
  weapon: WeaponId = 'fists';
  facing: Vec2 = { x: 0, y: 1 };

  private moveDir: Vec2 = { x: 0, y: 0 };
  private velocityValue: Vec2 = { x: 0, y: 0 };
  private attackCooldown = 0;
  private attackAnim = 0;
  private attackDuration = 0;
  private hurtTimer = 0;
  private invulnTimer = 0;
  private visualKey = '';

  constructor(
    pos: Vec2,
    private readonly bus: EventBus<GameEvents>,
  ) {
    super({
      pos: new Vector(pos.x, pos.y),
      z: pos.y,
      collisionType: CollisionType.PreventCollision,
    });
    this.state = new StateMachine<Player, PlayerState>(
      'idle',
      {
        dead: { enter: (player) => player.setVelocity(0, 0) },
        hurt: { enter: (player) => player.setVelocity(0, 0) },
      },
      this,
    );
    this.refreshVisual(true);
  }

  get isDead(): boolean {
    return this.health.isDead;
  }

  get isAttacking(): boolean {
    return this.attackAnim > 0;
  }

  get currentWeapon(): WeaponDef {
    return WEAPONS[this.weapon];
  }

  get velocity(): Vec2 {
    return { ...this.velocityValue };
  }

  get animationFrame(): number {
    return this.animation.snapshot.frame;
  }

  get visualState(): string {
    return this.animation.snapshot.state;
  }

  get attackProgress(): number {
    if (this.attackAnim <= 0 || this.attackDuration <= 0) return 0;
    return Math.min(1, 1 - this.attackAnim / this.attackDuration);
  }

  setMove(dir: Vec2): void {
    this.moveDir = normalize(dir);
  }

  tick(dt: number, passable: TilePassable, bounds?: TileBounds): void {
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.attackAnim = Math.max(0, this.attackAnim - dt);
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    if (this.isDead) {
      this.state.transition('dead');
      this.syncAnimation(dt);
      this.refreshVisual();
      return;
    }

    const starvationDamage = this.hunger.tick(dt);
    if (starvationDamage > 0) {
      this.health.damage(starvationDamage);
      if (this.isDead) {
        this.state.transition('dead');
        this.bus.emit('player:died', { elapsed: 0 });
        this.syncAnimation(dt);
        this.refreshVisual(true);
        return;
      }
    }

    const oldX = this.pos.x;
    const oldY = this.pos.y;
    const speedScale = this.attackAnim > 0 ? TUNING.player.attackSpeedScale : 1;
    const targetVelocity =
      this.hurtTimer > 0
        ? { x: 0, y: 0 }
        : {
            x: this.moveDir.x * PLAYER_CONFIG.speed * speedScale,
            y: this.moveDir.y * PLAYER_CONFIG.speed * speedScale,
          };
    this.velocityValue = approachVelocity(
      this.velocityValue,
      targetVelocity,
      PLAYER_CONFIG.speed,
      TUNING.player.accelTime,
      TUNING.player.decelTime,
      dt,
    );

    const result = moveCircle(
      { x: this.pos.x, y: this.pos.y },
      { x: this.velocityValue.x * dt, y: this.velocityValue.y * dt },
      this.radius,
      TILE_SIZE,
      passable,
      bounds,
    );
    this.pos.x = result.pos.x;
    this.pos.y = result.pos.y;
    if (result.blockedX) this.velocityValue.x = 0;
    if (result.blockedY) this.velocityValue.y = 0;

    const movedX = this.pos.x - oldX;
    const movedY = this.pos.y - oldY;
    const actualSpeed = Math.hypot(movedX, movedY) / Math.max(dt, 0.0001);
    if (Math.hypot(movedX, movedY) > 0.01) {
      this.facing = normalize({ x: movedX, y: movedY });
    }

    if (this.hurtTimer > 0) {
      this.state.transition('hurt');
    } else if (this.attackAnim > 0) {
      this.state.transition('attack');
    } else if (actualSpeed > TUNING.player.walkThreshold) {
      this.state.transition('walk');
    } else {
      this.state.transition('idle');
    }

    this.syncAnimation(dt);
    this.z = this.pos.y;
    this.refreshVisual();
  }

  tryAttack(): WeaponDef | null {
    if (this.isDead || this.hurtTimer > 0 || this.attackCooldown > 0) return null;
    const weapon = this.currentWeapon;
    if (weapon.ammoPerShot > 0 && this.inventory.ammo < weapon.ammoPerShot) return null;
    if (weapon.ammoPerShot > 0) this.inventory.ammo -= weapon.ammoPerShot;
    this.attackCooldown = weapon.cooldown;
    this.attackAnim = weapon.id === 'pistol' ? 0.12 : 0.18;
    this.attackDuration = this.attackAnim;
    this.state.transition('attack');
    this.syncAnimation(0);
    this.bus.emit('player:attack', {
      pos: { x: this.pos.x, y: this.pos.y },
      weapon: weapon.id,
      facing: { ...this.facing },
    });
    this.bus.emit('player:noise', {
      pos: { x: this.pos.x, y: this.pos.y },
      radius: weapon.noiseRadius,
    });
    this.refreshVisual(true);
    return weapon;
  }

  takeDamage(amount: number, from: Vec2, passable: TilePassable, bounds?: TileBounds): number {
    if (this.isDead || this.invulnTimer > 0) return 0;
    const applied = this.health.damage(amount);
    if (applied <= 0) return 0;
    this.invulnTimer = PLAYER_CONFIG.invulnerability;
    this.hurtTimer = 0.24;
    this.state.transition('hurt');
    const dx = this.pos.x - from.x;
    const dy = this.pos.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    const delta = { x: (dx / len) * 6, y: (dy / len) * 6 };
    const result = moveCircle(
      { x: this.pos.x, y: this.pos.y },
      delta,
      this.radius,
      TILE_SIZE,
      passable,
      bounds,
    );
    this.pos.x = result.pos.x;
    this.pos.y = result.pos.y;
    this.bus.emit('player:hurt', {
      amount: applied,
      health: this.health.current,
      maxHealth: this.health.max,
    });
    if (this.isDead) {
      this.state.transition('dead');
      this.bus.emit('player:died', { elapsed: 0 });
    }
    this.syncAnimation(0);
    this.refreshVisual(true);
    return applied;
  }

  heal(amount: number): number {
    const healed = this.health.heal(amount);
    if (healed > 0) this.bus.emit('player:heal', { amount: healed, health: this.health.current });
    return healed;
  }

  useBandage(): ItemResult {
    if (this.inventory.bandages <= 0) return { ok: false, message: 'Sem bandagens' };
    if (this.health.current >= this.health.max) return { ok: false, message: 'Vida cheia' };
    this.inventory.bandages--;
    const healed = this.heal(35);
    return { ok: true, message: `+${healed} vida` };
  }

  useFood(): ItemResult {
    if (this.inventory.food <= 0) return { ok: false, message: 'Sem comida' };
    if (this.hunger.current >= this.hunger.max && this.health.current >= this.health.max) {
      return { ok: false, message: 'Fome saciada' };
    }
    this.inventory.food--;
    const fed = this.hunger.eat(HUNGER_CONFIG.foodRestore);
    const healed = this.heal(HUNGER_CONFIG.foodHeal);
    const parts: string[] = [];
    if (fed > 0) parts.push(`+${fed} fome`);
    if (healed > 0) parts.push(`+${healed} vida`);
    return { ok: true, message: parts.join(' ') };
  }

  addItem(kind: ItemKind): string {
    const def = ITEMS[kind];
    if (kind === 'ammo') this.inventory.ammo += def.amount;
    else if (kind === 'bandage') this.inventory.bandages += def.amount;
    else if (kind === 'food') this.inventory.food += def.amount;
    else this.inventory.wood += def.amount;
    return def.label;
  }

  cycleWeapon(direction = 1): WeaponId {
    const index = WEAPON_ORDER.indexOf(this.weapon);
    const next = (index + direction + WEAPON_ORDER.length) % WEAPON_ORDER.length;
    this.weapon = WEAPON_ORDER[next] as WeaponId;
    this.refreshVisual(true);
    return this.weapon;
  }

  setWeapon(id: WeaponId): void {
    this.weapon = id;
    this.refreshVisual(true);
  }

  private setVelocity(_x: number, _y: number): void {
    this.moveDir = { x: 0, y: 0 };
    this.velocityValue = { x: 0, y: 0 };
  }

  applyRecoil(distance: number, passable: TilePassable, bounds?: TileBounds): void {
    const delta = { x: -this.facing.x * distance, y: -this.facing.y * distance };
    const result = moveCircle(
      { x: this.pos.x, y: this.pos.y },
      delta,
      this.radius,
      TILE_SIZE,
      passable,
      bounds,
    );
    this.pos.x = result.pos.x;
    this.pos.y = result.pos.y;
  }

  private syncAnimation(dt: number): void {
    this.animation.update(dt, {
      state: this.state.current,
      velocity: this.velocityValue,
      facing: this.facing,
      maxSpeed: PLAYER_CONFIG.speed,
      attacking: this.attackAnim > 0,
    });
  }

  private refreshVisual(force = false): void {
    const anim = this.animation.snapshot;
    const hurt = this.hurtTimer > 0 && Math.floor(this.hurtTimer * 40) % 2 === 0;
    const attackFrame = Math.floor(this.attackProgress * 4);
    const key = `${anim.state}|${anim.dir}|${anim.flipX}|${anim.frame}|${attackFrame}|${this.weapon}|${hurt}`;
    if (!force && key === this.visualKey) return;
    this.visualKey = key;
    this.graphics.use(
      playerGraphic({
        dir: anim.dir,
        flipX: anim.flipX,
        frame: anim.frame,
        weapon: this.weapon,
        attacking: anim.state === 'attack',
        hurt,
        moving: anim.state === 'walk',
        attackProgress: this.attackProgress,
      }),
    );
  }
}
