import { Actor, CollisionType, Vector } from 'excalibur';
import { Health } from '../components/health';
import { StateMachine } from '../components/state-machine';
import type { EventBus } from '../core/event-bus';
import type { GameEvents } from '../core/events';
import { normalize, type Vec2 } from '../core/math';
import { PLAYER_CONFIG, STARTING_INVENTORY } from '../data/difficulty';
import { ITEMS, type ItemKind } from '../data/items';
import { WEAPONS, WEAPON_ORDER, type WeaponDef, type WeaponId } from '../data/weapons';
import { moveCircle, type TilePassable } from '../systems/collision';
import { TILE_SIZE } from '../data/config';
import { facingFromVector, playerGraphic, type FacingDir } from '../graphics/sprites';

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
  readonly inventory: PlayerInventory = { ...STARTING_INVENTORY };
  readonly radius = PLAYER_CONFIG.radius;
  readonly state: StateMachine<Player, PlayerState>;
  weapon: WeaponId = 'fists';
  facing: Vec2 = { x: 0, y: 1 };

  private moveDir: Vec2 = { x: 0, y: 0 };
  private attackCooldown = 0;
  private attackAnim = 0;
  private hurtTimer = 0;
  private invulnTimer = 0;
  private walkTimer = 0;
  private walkFrame = 0;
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

  get animationFrame(): number {
    return this.walkFrame;
  }

  get visualState(): string {
    return this.state.current;
  }

  setMove(dir: Vec2): void {
    this.moveDir = normalize(dir);
  }

  tick(dt: number, passable: TilePassable): void {
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.attackAnim = Math.max(0, this.attackAnim - dt);
    this.hurtTimer = Math.max(0, this.hurtTimer - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);

    if (this.isDead) {
      this.state.transition('dead');
      this.refreshVisual();
      return;
    }

    if (this.hurtTimer > 0) {
      this.state.transition('hurt');
    } else if (this.attackAnim > 0) {
      this.state.transition('attack');
    } else if (this.moveDir.x !== 0 || this.moveDir.y !== 0) {
      this.state.transition('walk');
    } else {
      this.state.transition('idle');
    }

    if (this.hurtTimer <= 0 && (this.moveDir.x !== 0 || this.moveDir.y !== 0)) {
      const speed = this.attackAnim > 0 ? PLAYER_CONFIG.speed * 0.45 : PLAYER_CONFIG.speed;
      const delta = { x: this.moveDir.x * speed * dt, y: this.moveDir.y * speed * dt };
      const result = moveCircle(
        { x: this.pos.x, y: this.pos.y },
        delta,
        this.radius,
        TILE_SIZE,
        passable,
      );
      this.pos.x = result.pos.x;
      this.pos.y = result.pos.y;
      this.facing = this.moveDir;
    }

    if (this.state.current === 'walk') {
      this.walkTimer += dt;
      if (this.walkTimer >= 0.14) {
        this.walkTimer = 0;
        this.walkFrame = (this.walkFrame + 1) % 2;
      }
    } else {
      this.walkTimer = 0;
      this.walkFrame = 0;
    }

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
    this.state.transition('attack');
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

  takeDamage(amount: number, from: Vec2, passable?: TilePassable): number {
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
    if (passable) {
      const result = moveCircle(
        { x: this.pos.x, y: this.pos.y },
        delta,
        this.radius,
        TILE_SIZE,
        passable,
      );
      this.pos.x = result.pos.x;
      this.pos.y = result.pos.y;
    } else {
      this.pos.x += delta.x;
      this.pos.y += delta.y;
    }
    this.bus.emit('player:hurt', {
      amount: applied,
      health: this.health.current,
      maxHealth: this.health.max,
    });
    if (this.isDead) {
      this.state.transition('dead');
      this.bus.emit('player:died', { elapsed: 0 });
    }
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
    if (this.health.current >= this.health.max) return { ok: false, message: 'Vida cheia' };
    this.inventory.food--;
    const healed = this.heal(18);
    return { ok: true, message: `+${healed} vida` };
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
  }

  private refreshVisual(force = false): void {
    const dir = facingFromVector(this.facing.x, this.facing.y) as FacingDir;
    const hurt = this.hurtTimer > 0 && Math.floor(this.hurtTimer * 40) % 2 === 0;
    const key = `${dir}|${this.weapon}|${this.state.current}|${this.walkFrame}|${hurt}`;
    if (!force && key === this.visualKey) return;
    this.visualKey = key;
    this.graphics.use(playerGraphic(dir, this.walkFrame, this.weapon, this.isAttacking, hurt));
  }
}
