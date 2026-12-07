import {
  Actor,
  Axes,
  BoundingBox,
  Buttons,
  CollisionType,
  Engine,
  Keys,
  Scene,
  Vector,
} from 'excalibur';
import { music } from '../audio/music';
import { sfx } from '../audio/sfx';
import { EventBus } from '../core/event-bus';
import type { GameEvents, WaveRequest } from '../core/events';
import { GameClock, DEFAULT_CLOCK_CONFIG, type DayPhase } from '../core/game-clock';
import { ThreatDirector } from '../core/threat-director';
import { darknessAlpha } from '../core/lighting';
import { Rng } from '../core/rng';
import { distance, type Vec2 } from '../core/math';
import {
  DISTRICT,
  isDoorOrWindow,
  isEnemyPassableTile,
  solidBoundsForTile,
  isPlayerPassableTile,
  tileAt,
  tileCenter,
  type TileKind,
} from '../data/map/district';
import {
  MAP_COLS,
  MAP_ROWS,
  TILE_SIZE,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../data/config';
import { PLAYER_CONFIG, PHASE_MODIFIERS, type ThreatModifiers } from '../data/difficulty';
import type { EnemyKind } from '../data/enemies';
import { TUNING } from '../data/tuning';
import { ITEM_ORDER } from '../data/items';
import { STORY_NPCS } from '../data/story';
import { WEAPONS, type WeaponId } from '../data/weapons';
import { Player } from '../entities/Player';
import { Enemy, type BarricadeTarget, type EnemyContext } from '../entities/Enemy';
import { Pickup } from '../entities/Pickup';
import { Projectile } from '../entities/Projectile';
import { Barricade } from '../entities/Barricade';
import { Npc } from '../entities/Npc';
import { renderGround } from '../graphics/tile-renderer';
import {
  bloodGraphic,
  carGraphic,
  particleGraphic,
  lampGraphic,
  nestGraphic,
  treeGraphic,
} from '../graphics/sprites';
import { Hud, type HudState } from '../ui/Hud';
import { Overlay, type EndStats } from '../ui/Overlay';
import { DialogueBox, type DialogueView } from '../ui/DialogueBox';
import { LightingOverlay, type LightSource } from '../ui/LightingOverlay';
import { DebugOverlay } from '../debug/DebugOverlay';
import { inMeleeArc, segmentCircleHit } from '../systems/combat';
import { hasLineOfSight } from '../systems/line-of-sight';
import type { TileBounds } from '../systems/collision';
import { findDropPosition } from '../systems/loot';
import { countAlive } from '../systems/enemy-count';
import { InputBuffer } from '../systems/input-buffer';
import { DialogueController } from '../systems/dialogue';
import { NPC_INTERACT_PADDING, withinInteractRange } from '../systems/interaction';
import type { GridPoint } from '../core/astar';

type GamePhase = 'intro' | 'playing' | 'victory' | 'defeat';

interface Effect {
  actor: Actor;
  life: number;
  maxLife: number;
  velocity?: Vec2;
  gravity?: number;
}

const tileKey = (x: number, y: number): string => `${x},${y}`;

export class GameScene extends Scene {
  private game!: Engine;
  private readonly bus = new EventBus<GameEvents>();
  private clock!: GameClock;
  private director!: ThreatDirector;
  private player!: Player;
  private hud!: Hud;
  private overlay!: Overlay;
  private lighting!: LightingOverlay;
  private debug!: DebugOverlay;
  private dialogueBox!: DialogueBox;
  private readonly dialogue = new DialogueController();
  private activeNpc: Npc | null = null;
  private fps = 60;
  private hitStop = 0;
  private readonly attackBuffer = new InputBuffer();
  private readonly rng = new Rng(20261125);

  private enemies: Enemy[] = [];
  private npcs: Npc[] = [];
  private pickups: Pickup[] = [];
  private projectiles: Projectile[] = [];
  private effects: Effect[] = [];
  private readonly barricades = new Map<string, Barricade>();
  private readonly lampPositions: Vec2[] = [];
  private readonly windowPositions: Vec2[] = [];
  private spawnPoints: Vec2[] = [];

  private phase: GamePhase = 'intro';
  private modifiers: ThreatModifiers = PHASE_MODIFIERS.day;
  private spawnTimer = 3;
  private kills = 0;
  private prompt = '';
  private message = '';
  private messageTimer = 0;
  private readonly unsubscribers: Array<() => void> = [];

  onInitialize(engine: Engine): void {
    this.game = engine;
    this.bus.clear();
    this.unsubscribers.length = 0;
    this.setupSystems();
    this.setupWorld();
    this.setupUi();
    this.updateLighting();
    this.updateHud();
    engine.input.gamepads.pollingEnabled = true;
  }

  onDeactivate(): void {
    for (const unsubscribe of this.unsubscribers) unsubscribe();
    this.unsubscribers.length = 0;
    this.director?.dispose();
  }

  onPreUpdate(_engine: Engine, elapsed: number): void {
    const dt = Math.min(0.05, elapsed / 1000);
    this.fps = this.fps * 0.9 + (1 / Math.max(dt, 0.001)) * 0.1;
    if (this.game.input.keyboard.wasPressed(Keys.F1)) this.debug.toggle();

    if (this.phase === 'intro') {
      this.overlay.tick(dt);
      this.updateLighting();
      this.updateHud();
      this.updateDebug();
      if (this.startPressed()) {
        this.phase = 'playing';
        this.hud.graphics.opacity = 1;
        this.overlay.hide();
        this.notify('Sobreviva ate o amanhecer.', 3);
      }
      return;
    }

    if (this.phase === 'victory' || this.phase === 'defeat') {
      if (this.restartPressed()) this.restart();
      this.updateLighting();
      this.updateHud();
      this.updateDebug();
      return;
    }

    this.attackBuffer.tick(dt);
    this.updateMessage(dt);
    this.clock.update(dt);
    this.director.update(dt);
    this.handleInput();
    const worldDt = this.hitStop > 0 ? dt * 0.15 : dt;
    this.hitStop = Math.max(0, this.hitStop - dt);
    this.player.tick(worldDt, (tx, ty) => this.playerPassable(tx, ty), this.tileBounds);
    this.updateEnemies(worldDt);
    this.updatePickups(worldDt);
    this.updateNpcs(worldDt);
    this.updateProjectiles(worldDt);
    this.updateEffects(worldDt);
    this.updateTrickle(dt);
    this.updatePrompt();
    this.updateLighting();
    this.updateHud();
    this.updateDebug();

    if (this.player.isDead) this.endGame(false);
    else if (this.clock.isFinished) this.endGame(true);
  }

  private setupSystems(): void {
    this.clock = new GameClock(
      DEFAULT_CLOCK_CONFIG,
      (phase, previous) => this.bus.emit('clock:phase', { phase, previous }),
      (time) => this.bus.emit('clock:hour', time),
      () => this.bus.emit('clock:dawn', { elapsed: this.clock.elapsed }),
    );

    this.subscribe('threat:modifiers', (modifiers) => {
      this.modifiers = modifiers;
    });
    this.subscribe('threat:wave', (wave) => this.spawnWave(wave));
    this.subscribe('player:noise', (noise) => {
      for (const enemy of this.enemies) {
        enemy.hear({ pos: noise.pos, radius: noise.radius, source: 'player' });
      }
    });
    this.subscribe('player:attack', ({ weapon }) => {
      sfx.play(weapon === 'pistol' ? 'shot' : 'melee');
    });
    this.subscribe('player:hurt', () => sfx.play('hurt'));
    this.subscribe('player:heal', () => sfx.play('heal'));
    this.subscribe('item:collected', () => sfx.play('pickup'));
    this.subscribe('barricade:built', () => sfx.play('barricade'));
    this.subscribe('barricade:destroyed', () => sfx.play('barricadeBreak'));
    this.subscribe('game:victory', () => sfx.play('victory'));
    this.subscribe('game:defeat', () => sfx.play('defeat'));
    this.subscribe('enemy:died', ({ pos }) => {
      this.kills++;
      this.spawnBlood(pos);
      sfx.play('enemyDie');
      if (this.rng.chance(0.4)) this.dropPickup(pos);
    });
    this.subscribe('player:died', () => this.endGame(false));
    this.subscribe('clock:phase', ({ phase }) => this.onPhase(phase));
    this.subscribe('clock:dawn', () => this.notify('O sol esta nascendo...', 3));

    this.director = new ThreatDirector(this.bus, this.clock);
    this.modifiers = this.director.modifiers;
  }

  private setupWorld(): void {
    const ground = new Actor({
      pos: new Vector(WORLD_WIDTH / 2, WORLD_HEIGHT / 2),
      z: -10000,
      collisionType: CollisionType.PreventCollision,
    });
    ground.graphics.use(renderGround(DISTRICT));
    this.add(ground);

    let itemIndex = 0;
    for (let y = 0; y < DISTRICT.rows; y++) {
      for (let x = 0; x < DISTRICT.cols; x++) {
        const tile = DISTRICT.tiles[y]?.[x] as TileKind;
        const center = tileCenter({ x, y });
        if (tile === 'T') this.addProp(treeGraphic(), center, center.y);
        else if (tile === 'C') this.addProp(carGraphic(), center, center.y);
        else if (tile === 'L') {
          this.addProp(lampGraphic(), center, center.y);
          this.lampPositions.push(center);
        } else if (tile === 'N') {
          this.addProp(nestGraphic(), center, center.y);
          const enemy = new Enemy(center, 'base', { speed: 1, damage: 1 }, this.bus, false);
          this.add(enemy);
          this.enemies.push(enemy);
        } else if (tile === 'I') {
          const kind = ITEM_ORDER[itemIndex % ITEM_ORDER.length] ?? 'ammo';
          itemIndex++;
          const pickup = new Pickup(center, kind);
          this.add(pickup);
          this.pickups.push(pickup);
        } else if (tile === 'D' || tile === 'W') {
          this.windowPositions.push(center);
        }
      }
    }

    for (const def of STORY_NPCS) {
      const npc = new Npc(def, tileCenter(def.tile));
      this.add(npc);
      this.npcs.push(npc);
    }

    const spawn = tileCenter(DISTRICT.playerSpawn);
    this.player = new Player(spawn, this.bus);
    this.add(this.player);

    this.camera.pos = new Vector(spawn.x, spawn.y);
    this.camera.zoom = 1;
    this.camera.strategy.elasticToActor(
      this.player,
      TUNING.camera.elasticity,
      TUNING.camera.friction,
    );
    this.camera.strategy.limitCameraBounds(new BoundingBox(0, 0, WORLD_WIDTH, WORLD_HEIGHT));

    this.buildSpawnPoints();
  }

  private addProp(graphic: ReturnType<typeof treeGraphic>, center: Vec2, z: number): void {
    const actor = new Actor({
      pos: new Vector(center.x, center.y - 2),
      z,
      collisionType: CollisionType.PreventCollision,
    });
    actor.graphics.use(graphic);
    this.add(actor);
  }

  private buildSpawnPoints(): void {
    const home = tileCenter(DISTRICT.playerSpawn);
    const candidates: Vec2[] = [];
    for (const nest of DISTRICT.nests) candidates.push(tileCenter(nest));
    for (let x = 3; x < MAP_COLS - 3; x += 3) {
      candidates.push(tileCenter({ x, y: 3 }));
      candidates.push(tileCenter({ x, y: MAP_ROWS - 4 }));
    }
    for (let y = 3; y < MAP_ROWS - 3; y += 3) {
      candidates.push(tileCenter({ x: 3, y }));
      candidates.push(tileCenter({ x: MAP_COLS - 4, y }));
    }
    this.spawnPoints = candidates.filter((point) => {
      const tile = tileAt(
        DISTRICT,
        Math.floor(point.x / TILE_SIZE),
        Math.floor(point.y / TILE_SIZE),
      );
      return isEnemyPassableTile(tile) && distance(point, home) > 90;
    });
  }

  private setupUi(): void {
    this.lighting = new LightingOverlay();
    this.add(this.lighting);
    this.hud = new Hud();
    this.hud.graphics.opacity = 0;
    this.add(this.hud);
    this.dialogueBox = new DialogueBox();
    this.add(this.dialogueBox);
    this.overlay = new Overlay();
    this.add(this.overlay);
    this.overlay.show('intro');
    this.debug = new DebugOverlay();
    this.add(this.debug);
  }

  private subscribe<K extends keyof GameEvents>(
    event: K,
    handler: (payload: GameEvents[K]) => void,
  ): void {
    this.unsubscribers.push(this.bus.on(event, handler));
  }

  private onPhase(phase: DayPhase): void {
    if (phase === 'dusk') {
      this.notify('ENTARDECER: volte e reforce a casa!', 4.5);
      sfx.play('dusk');
    } else if (phase === 'night') {
      this.notify('A NOITE CHEGOU', 3.5);
      sfx.play('night');
    } else if (phase === 'dawn') {
      this.notify('O sol esta nascendo...', 3);
      sfx.play('dawn');
    }
  }

  private playerPassable(tx: number, ty: number): boolean {
    return isPlayerPassableTile(tileAt(DISTRICT, tx, ty));
  }

  private readonly tileBounds: TileBounds = (tx, ty) =>
    solidBoundsForTile(tileAt(DISTRICT, tx, ty));

  private playerSightPassable(tx: number, ty: number): boolean {
    return this.playerPassable(tx, ty) && !this.barricades.has(tileKey(tx, ty));
  }

  private hasSight(from: Vec2, to: Vec2): boolean {
    return hasLineOfSight(from, to, TILE_SIZE, (tx, ty) => this.playerSightPassable(tx, ty));
  }

  private enemyPassable(tx: number, ty: number, ignoreBarricades = false): boolean {
    if (!isEnemyPassableTile(tileAt(DISTRICT, tx, ty))) return false;
    if (!ignoreBarricades && this.barricades.has(tileKey(tx, ty))) return false;
    return true;
  }

  private activePad(): ReturnType<Engine['input']['gamepads']['at']> | null {
    if (!this.game.input.gamepads.supported) return null;
    return this.game.input.gamepads.getValidGamepads()[0] ?? null;
  }

  private handleInput(): void {
    const keyboard = this.game.input.keyboard;
    const pad = this.activePad();

    if (this.dialogue.active) {
      this.player.setMove({ x: 0, y: 0 });
      const advance = keyboard.wasPressed(Keys.KeyE) || Boolean(pad?.wasButtonPressed(Buttons.Face3));
      if (advance) this.advanceDialogue();
      return;
    }

    let mx = 0;
    let my = 0;
    if (keyboard.isHeld(Keys.A) || keyboard.isHeld(Keys.Left)) mx--;
    if (keyboard.isHeld(Keys.D) || keyboard.isHeld(Keys.Right)) mx++;
    if (keyboard.isHeld(Keys.W) || keyboard.isHeld(Keys.Up)) my--;
    if (keyboard.isHeld(Keys.S) || keyboard.isHeld(Keys.Down)) my++;
    if (mx === 0 && my === 0 && pad) {
      const ax = pad.getAxes(Axes.LeftStickX);
      const ay = pad.getAxes(Axes.LeftStickY);
      if (Math.abs(ax) > 0.3) mx = Math.sign(ax);
      if (Math.abs(ay) > 0.3) my = Math.sign(ay);
    }
    this.player.setMove({ x: mx, y: my });

    const attack =
      keyboard.wasPressed(Keys.Space) ||
      keyboard.wasPressed(Keys.KeyJ) ||
      Boolean(pad?.wasButtonPressed(Buttons.Face1));
    if (attack) this.attackBuffer.press(TUNING.input.buffer);
    if (this.attackBuffer.active) this.attackBuffer.tryConsume(() => this.doAttack());

    const interact =
      keyboard.wasPressed(Keys.KeyE) || Boolean(pad?.wasButtonPressed(Buttons.Face3));
    if (interact) this.doInteract();

    const cycle =
      keyboard.wasPressed(Keys.KeyQ) || Boolean(pad?.wasButtonPressed(Buttons.Face2));
    if (cycle) {
      const weapon = this.player.cycleWeapon();
      this.notify(`Arma: ${WEAPONS[weapon].name}`, 1.1);
    }

    if (keyboard.wasPressed(Keys.Digit1)) this.player.setWeapon('fists');
    if (keyboard.wasPressed(Keys.Digit2)) this.player.setWeapon('bat');
    if (keyboard.wasPressed(Keys.Digit3)) this.player.setWeapon('pistol');

    const bandage = keyboard.wasPressed(Keys.KeyH) || Boolean(pad?.wasButtonPressed(Buttons.Face4));
    if (bandage) {
      const result = this.player.useBandage();
      this.notify(result.message, 1.4);
    }
    if (keyboard.wasPressed(Keys.KeyF)) {
      const result = this.player.useFood();
      this.notify(result.message, 1.4);
    }
    if (keyboard.wasPressed(Keys.KeyM)) {
      const enabled = sfx.toggle();
      music.setEnabled(enabled);
      this.notify(enabled ? 'Audio ligado' : 'Audio desligado', 1.2);
    }
  }

  private doAttack(): boolean {
    const weapon = this.player.tryAttack();
    if (!weapon) {
      if (this.player.currentWeapon.id === 'pistol' && this.player.inventory.ammo <= 0) {
        this.notify('Sem municao', 1.1);
      }
      return false;
    }
    const origin = { x: this.player.pos.x, y: this.player.pos.y };
    if (weapon.id === 'pistol') {
      const spawn = {
        x: origin.x + this.player.facing.x * 10,
        y: origin.y + this.player.facing.y * 10,
      };
      const projectile = new Projectile(
        spawn,
        this.player.facing,
        weapon.projectileSpeed,
        weapon.damage,
      );
      this.add(projectile);
      this.projectiles.push(projectile);
      this.player.applyRecoil(
        TUNING.juice.recoil,
        (tx, ty) => this.playerPassable(tx, ty),
        this.tileBounds,
      );
      this.camera.shake(
        TUNING.camera.shake.shot,
        TUNING.camera.shake.shot * 0.7,
        TUNING.camera.shake.duration * 1000,
      );
      return true;
    }
    for (const enemy of [...this.enemies]) {
      if (enemy.isDead) continue;
      if (!this.hasSight(origin, { x: enemy.pos.x, y: enemy.pos.y })) continue;
      const hit = inMeleeArc(
        origin,
        this.player.facing,
        weapon.range,
        weapon.arcCos,
        { x: enemy.pos.x, y: enemy.pos.y },
        enemy.radius,
      );
      if (hit) {
        const applied = enemy.takeDamage(weapon.damage, origin, weapon.knockback);
        if (applied > 0) {
          this.spawnBlood({ x: enemy.pos.x, y: enemy.pos.y });
          this.impact(TUNING.camera.shake.hit);
          sfx.play('hit');
        }
      }
    }
    this.spawnMeleeTreeFragments(origin, weapon.range, weapon.arcCos);
    return true;
  }

  private spawnMeleeTreeFragments(origin: Vec2, range: number, arcCos: number): void {
    const playerTile = {
      x: Math.floor(origin.x / TILE_SIZE),
      y: Math.floor(origin.y / TILE_SIZE),
    };
    const reach = Math.ceil(range / TILE_SIZE) + 1;
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const x = playerTile.x + dx;
        const y = playerTile.y + dy;
        if (tileAt(DISTRICT, x, y) !== 'T') continue;
        const center = tileCenter({ x, y });
        if (!inMeleeArc(origin, this.player.facing, range, arcCos, center, 8)) continue;
        this.spawnFragments(center, ['#2f5a36', '#3d6e42', '#2a1d14']);
        return;
      }
    }
  }

  private impact(strength: number): void {
    this.hitStop = Math.max(this.hitStop, TUNING.juice.hitStop);
    this.camera.shake(
      strength,
      strength * 0.7,
      TUNING.camera.shake.duration * 1000,
    );
  }

  private doInteract(): void {
    const npc = this.nearestNpc();
    if (npc) {
      this.startDialogue(npc);
      return;
    }

    const pickup = this.nearestPickup();
    if (pickup) {
      const def = pickup.collect();
      const label = this.player.addItem(def.kind);
      this.remove(pickup);
      this.pickups = this.pickups.filter((item) => item !== pickup);
      this.bus.emit('item:collected', { kind: def.kind });
      this.notify(`+${def.amount} ${label}`, 1.2);
      return;
    }

    const spot = this.nearestBarricadeSpot();
    if (!spot) return;
    if (this.player.inventory.wood <= 0) {
      this.notify('Sem madeira para barricar', 1.4);
      return;
    }
    this.player.inventory.wood--;
    const position = tileCenter(spot);
    const barricade = new Barricade(spot, position);
    this.add(barricade);
    this.barricades.set(tileKey(spot.x, spot.y), barricade);
    this.bus.emit('barricade:built', { tile: spot });
    this.notify('Barricada erguida', 1.2);
  }

  private nearestPickup(): Pickup | null {
    let best: Pickup | null = null;
    let bestDistance = Infinity;
    for (const pickup of this.pickups) {
      if (pickup.collected || pickup.isKilled) continue;
      if (!withinInteractRange(this.player.pos, pickup.pos)) continue;
      const d = distance(
        { x: this.player.pos.x, y: this.player.pos.y },
        { x: pickup.pos.x, y: pickup.pos.y },
      );
      if (d < bestDistance && this.hasSight(this.player.pos, pickup.pos)) {
        bestDistance = d;
        best = pickup;
      }
    }
    return best;
  }

  private nearestNpc(): Npc | null {
    let best: Npc | null = null;
    let bestDistance = Infinity;
    for (const npc of this.npcs) {
      if (!withinInteractRange(this.player.pos, npc.pos, NPC_INTERACT_PADDING)) continue;
      const d = distance(
        { x: this.player.pos.x, y: this.player.pos.y },
        { x: npc.pos.x, y: npc.pos.y },
      );
      if (d < bestDistance && this.hasSight(this.player.pos, npc.pos)) {
        bestDistance = d;
        best = npc;
      }
    }
    return best;
  }

  private startDialogue(npc: Npc): void {
    this.activeNpc = npc;
    const first = !npc.talked;
    this.dialogue.start(first ? npc.def.lines : npc.def.repeatLines);
    this.player.setMove({ x: 0, y: 0 });
    this.showDialogueLine();
    if (!first) return;
    npc.talked = true;
  }

  private advanceDialogue(): void {
    if (this.dialogue.advance()) {
      this.showDialogueLine();
      return;
    }
    this.endDialogue();
  }

  private showDialogueLine(): void {
    const npc = this.activeNpc;
    if (!npc) return;
    const view: DialogueView = {
      name: npc.def.name,
      role: npc.def.role,
      text: this.dialogue.line,
      hint: this.dialogue.isLast ? '[E] encerrar' : '[E] continuar',
    };
    this.dialogueBox.show(view);
  }

  private endDialogue(): void {
    this.activeNpc = null;
    this.dialogue.reset();
    this.dialogueBox.hide();
  }

  private nearestBarricadeSpot(): GridPoint | null {
    const playerTile = {
      x: Math.floor(this.player.pos.x / TILE_SIZE),
      y: Math.floor(this.player.pos.y / TILE_SIZE),
    };
    let best: GridPoint | null = null;
    let bestDistance = Infinity;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const x = playerTile.x + dx;
        const y = playerTile.y + dy;
        const tile = tileAt(DISTRICT, x, y);
        if (!isDoorOrWindow(tile)) continue;
        if (this.barricades.has(tileKey(x, y))) continue;
        const center = tileCenter({ x, y });
        if (!withinInteractRange(this.player.pos, center)) continue;
        const d = distance({ x: this.player.pos.x, y: this.player.pos.y }, center);
        if (d < bestDistance && this.hasSight(this.player.pos, center)) {
          bestDistance = d;
          best = { x, y };
        }
      }
    }
    return best;
  }

  private buildEnemyContext(): EnemyContext {
    return {
      playerPos: { x: this.player.pos.x, y: this.player.pos.y },
      playerRadius: this.player.radius,
      playerAlive: !this.player.isDead,
      passable: (tx, ty, ignore) => this.enemyPassable(tx, ty, ignore),
      bounds: this.tileBounds,
      findBarricade: (from) => this.findBarricade(from),
      damageBarricade: (tile, amount) => this.damageBarricade(tile, amount),
      attackPlayer: (enemy, damage) => {
        const applied = this.player.takeDamage(
          damage,
          { x: enemy.pos.x, y: enemy.pos.y },
          (tx, ty) => this.playerPassable(tx, ty),
          this.tileBounds,
        );
        if (applied > 0) {
          this.spawnBlood({ x: this.player.pos.x, y: this.player.pos.y });
          this.impact(TUNING.camera.shake.hurt);
        }
      },
      isNight: this.clock.phase === 'night',
    };
  }

  private updateEnemies(dt: number): void {
    const context = this.buildEnemyContext();
    for (const enemy of [...this.enemies]) {
      if (enemy.isKilled) continue;
      enemy.tick(dt, context);
      if (enemy.readyToRemove) {
        this.remove(enemy);
        this.enemies = this.enemies.filter((item) => item !== enemy);
      }
    }
  }

  private updatePickups(dt: number): void {
    for (const pickup of this.pickups) {
      if (!pickup.isKilled) pickup.tick(dt);
    }
  }

  private updateNpcs(dt: number): void {
    for (const npc of this.npcs) npc.tick(dt);
  }

  private updateProjectiles(dt: number): void {
    for (const projectile of [...this.projectiles]) {
      if (projectile.isKilled) {
        if (projectile.wasBlocked) {
          this.spawnImpactFragments({ x: projectile.pos.x, y: projectile.pos.y });
        }
        this.remove(projectile);
        this.projectiles = this.projectiles.filter((item) => item !== projectile);
        continue;
      }
      const from = { x: projectile.pos.x, y: projectile.pos.y };
      projectile.tick(dt, (pos) => this.projectileBlocked(pos));
      if (projectile.isKilled) {
        this.remove(projectile);
        this.projectiles = this.projectiles.filter((item) => item !== projectile);
        continue;
      }
      for (const enemy of [...this.enemies]) {
        if (enemy.isDead) continue;
        const hit = segmentCircleHit(
          from,
          { x: projectile.pos.x, y: projectile.pos.y },
          { x: enemy.pos.x, y: enemy.pos.y },
          projectile.radius + enemy.radius,
        );
        if (hit) {
          const applied = enemy.takeDamage(
            projectile.damage,
            { x: projectile.pos.x, y: projectile.pos.y },
            8,
          );
          if (applied > 0) {
            this.spawnBlood({ x: enemy.pos.x, y: enemy.pos.y });
            this.impact(TUNING.camera.shake.hit);
            sfx.play('hit');
          }
          projectile.kill();
          this.remove(projectile);
          this.projectiles = this.projectiles.filter((item) => item !== projectile);
          break;
        }
      }
    }
  }

  private projectileBlocked(pos: Vec2): boolean {
    const tx = Math.floor(pos.x / TILE_SIZE);
    const ty = Math.floor(pos.y / TILE_SIZE);
    const tile = tileAt(DISTRICT, tx, ty);
    if (!isPlayerPassableTile(tile)) {
      const bounds = solidBoundsForTile(tile);
      if (!bounds) return true;
      const localX = pos.x - tx * TILE_SIZE;
      const localY = pos.y - ty * TILE_SIZE;
      return (
        localX >= bounds.x &&
        localX <= bounds.x + bounds.width &&
        localY >= bounds.y &&
        localY <= bounds.y + bounds.height
      );
    }
    return this.barricades.has(tileKey(tx, ty));
  }

  private updateEffects(dt: number): void {
    for (const effect of [...this.effects]) {
      effect.life -= dt;
      if (effect.velocity) {
        effect.velocity.y += (effect.gravity ?? 0) * dt;
        effect.actor.pos.x += effect.velocity.x * dt;
        effect.actor.pos.y += effect.velocity.y * dt;
        effect.actor.z = effect.actor.pos.y + 2;
      }
      effect.actor.graphics.opacity = Math.max(0, effect.life / effect.maxLife);
      if (effect.life <= 0) {
        this.remove(effect.actor);
        this.effects = this.effects.filter((item) => item !== effect);
      }
    }
  }

  private updateTrickle(dt: number): void {
    if (this.clock.phase !== 'night' && this.clock.phase !== 'dawn') return;
    if (countAlive(this.enemies) >= this.modifiers.maxAlive) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    this.spawnEnemy(this.trickleKind());
    this.spawnTimer = Math.max(3, this.modifiers.spawnInterval);
  }

  private trickleKind(): EnemyKind {
    const progress = this.clock.nightProgress;
    const roll = this.rng.next();
    if (progress < 0.3) return roll < 0.65 ? 'small' : 'base';
    if (progress < 0.7) return roll < 0.4 ? 'small' : roll < 0.85 ? 'base' : 'axe';
    return roll < 0.15 ? 'base' : roll < 0.55 ? 'axe' : 'big';
  }

  private spawnWave(wave: WaveRequest): void {
    for (const kind of wave.kinds) {
      if (countAlive(this.enemies) >= wave.modifiers.maxAlive) break;
      this.spawnEnemy(kind, wave.modifiers);
    }
    if (wave.index === 0) {
      this.notify('Eles estao vindo...', 2.4);
      sfx.play('wave');
    }
  }

  private spawnEnemy(
    kind: EnemyKind,
    modifiers: ThreatModifiers = this.modifiers,
  ): void {
    const playerPos = { x: this.player.pos.x, y: this.player.pos.y };
    const candidates = this.spawnPoints.filter((point) => distance(point, playerPos) > 130);
    const pool = candidates.length > 0 ? candidates : this.spawnPoints;
    if (pool.length === 0) return;
    const point = this.rng.pick(pool);
    const enemy = new Enemy(
      point,
      kind,
      { speed: modifiers.speed, damage: modifiers.damage },
      this.bus,
      true,
    );
    this.add(enemy);
    this.enemies.push(enemy);
    this.bus.emit('enemy:spawned', { kind });
  }

  private findBarricade(from: Vec2): BarricadeTarget | null {
    let best: BarricadeTarget | null = null;
    let bestDistance = Infinity;
    for (const barricade of this.barricades.values()) {
      if (barricade.destroyed) continue;
      const d = distance(from, { x: barricade.pos.x, y: barricade.pos.y });
      if (d < bestDistance) {
        bestDistance = d;
        best = { tile: barricade.tile, pos: { x: barricade.pos.x, y: barricade.pos.y } };
      }
    }
    return best;
  }

  private damageBarricade(tile: GridPoint, amount: number): void {
    const key = tileKey(tile.x, tile.y);
    const barricade = this.barricades.get(key);
    if (!barricade) return;
    const destroyed = barricade.damage(amount);
    this.spawnFragments({ x: barricade.pos.x, y: barricade.pos.y }, ['#8a5a2b', '#a9713a', '#5a3a1e']);
    if (destroyed) {
      this.barricades.delete(key);
      this.remove(barricade);
      this.bus.emit('barricade:destroyed', { tile });
      this.notify('Uma barricada caiu!', 1.6);
    } else {
      sfx.play('barricadeHit');
    }
  }

  private spawnBlood(pos: Vec2): void {
    const actor = new Actor({
      pos: new Vector(pos.x, pos.y + 4),
      z: pos.y + 1,
      collisionType: CollisionType.PreventCollision,
    });
    actor.graphics.use(bloodGraphic());
    this.add(actor);
    this.effects.push({ actor, life: 0.45, maxLife: 0.45 });
    this.spawnParticles(pos, ['#c8402f', '#8f1f1f', '#e06a4a'], 6, 52, 150, 0.45);
  }

  private spawnImpactFragments(pos: Vec2): void {
    const tx = Math.floor(pos.x / TILE_SIZE);
    const ty = Math.floor(pos.y / TILE_SIZE);
    if (this.barricades.has(tileKey(tx, ty))) {
      this.spawnFragments(pos, ['#8a5a2b', '#a9713a', '#5a3a1e']);
      return;
    }
    const tile = tileAt(DISTRICT, tx, ty);
    if (tile === 'T') {
      this.spawnFragments(pos, ['#2f5a36', '#3d6e42', '#2a1d14']);
      return;
    }
    if (tile === 'C') {
      this.spawnFragments(pos, ['#8fa3ad', '#5c3a3a', '#6d4747']);
      return;
    }
    this.spawnFragments(pos, ['#6b5548', '#3a2d27', '#8a7a6a']);
  }

  private spawnFragments(pos: Vec2, colors: readonly string[]): void {
    this.spawnParticles(pos, colors, 4, 62, 170, 0.38);
  }

  private spawnParticles(
    pos: Vec2,
    colors: readonly string[],
    count: number,
    speed: number,
    gravity: number,
    life: number,
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = this.rng.range(0, Math.PI * 2);
      const velocity = this.rng.range(speed * 0.35, speed);
      const actor = new Actor({
        pos: new Vector(pos.x, pos.y),
        z: pos.y + 2,
        collisionType: CollisionType.PreventCollision,
      });
      actor.graphics.use(particleGraphic(this.rng.pick(colors), 2));
      this.add(actor);
      this.effects.push({
        actor,
        life,
        maxLife: life,
        velocity: { x: Math.cos(angle) * velocity, y: Math.sin(angle) * velocity - 20 },
        gravity,
      });
    }
  }

  private dropPickup(pos: Vec2): void {
    const dropPos = findDropPosition(
      pos,
      () => ({ x: this.rng.range(-8, 8), y: this.rng.range(-6, 6) }),
      TILE_SIZE,
      (tx, ty) => this.playerSightPassable(tx, ty),
    );
    if (!dropPos) return;
    const kind = this.rng.pick(ITEM_ORDER);
    const pickup = new Pickup(dropPos, kind);
    this.add(pickup);
    this.pickups.push(pickup);
  }

  private updatePrompt(): void {
    if (this.dialogue.active) {
      this.prompt = '';
      return;
    }
    const npc = this.nearestNpc();
    if (npc) {
      this.prompt = `[E] Falar com ${npc.def.name}`;
      return;
    }
    const pickup = this.nearestPickup();
    if (pickup) {
      this.prompt = `[E] Pegar ${pickup.def.label}`;
      return;
    }
    const spot = this.nearestBarricadeSpot();
    if (spot) {
      const tile = tileAt(DISTRICT, spot.x, spot.y);
      const name = tile === 'W' ? 'janela' : 'porta';
      this.prompt =
        this.player.inventory.wood > 0
          ? `[E] Barricar ${name} (madeira ${this.player.inventory.wood})`
          : `Sem madeira para barricar a ${name}`;
      return;
    }
    this.prompt = '';
  }

  private updateLighting(): void {
    const alpha = darknessAlpha(this.clock.phase, this.clock.phaseProgress);
    const camera = this.camera.pos;
    this.lighting.pos.setTo(camera.x, camera.y);
    const toScreen = (point: Vec2): Vec2 => ({
      x: point.x - camera.x + VIEW_WIDTH / 2,
      y: point.y - camera.y + VIEW_HEIGHT / 2,
    });
    const lights: LightSource[] = [];
    const playerLight = toScreen({ x: this.player.pos.x, y: this.player.pos.y });
    lights.push({ x: playerLight.x, y: playerLight.y, radius: 52, strength: 0.95 });
    for (const lamp of this.lampPositions) {
      const screen = toScreen(lamp);
      if (
        screen.x < -40 ||
        screen.y < -40 ||
        screen.x > VIEW_WIDTH + 40 ||
        screen.y > VIEW_HEIGHT + 40
      ) {
        continue;
      }
      lights.push({ x: screen.x, y: screen.y - 6, radius: 38, strength: 0.7 });
    }
    if (this.clock.phase !== 'day') {
      for (const window of this.windowPositions) {
        const screen = toScreen(window);
        if (
          screen.x < -30 ||
          screen.y < -30 ||
          screen.x > VIEW_WIDTH + 30 ||
          screen.y > VIEW_HEIGHT + 30
        ) {
          continue;
        }
        lights.push({ x: screen.x, y: screen.y, radius: 26, strength: 0.45 });
      }
    }
    this.lighting.setFrame(alpha, lights);
  }

  private updateDebug(): void {
    if (!this.debug.isVisible) return;
    const player = this.player;
    const velocity = player.velocity;
    const speed = Math.hypot(velocity.x, velocity.y);

    const camera = this.camera.pos;
    const solids: Array<{
      x: number;
      y: number;
      kind: string;
      bounds?: { x: number; y: number; width: number; height: number };
    }> = [];
    const minX = Math.max(0, Math.floor((camera.x - VIEW_WIDTH / 2 - TILE_SIZE) / TILE_SIZE));
    const maxX = Math.min(MAP_COLS - 1, Math.floor((camera.x + VIEW_WIDTH / 2 + TILE_SIZE) / TILE_SIZE));
    const minY = Math.max(0, Math.floor((camera.y - VIEW_HEIGHT / 2 - TILE_SIZE) / TILE_SIZE));
    const maxY = Math.min(MAP_ROWS - 1, Math.floor((camera.y + VIEW_HEIGHT / 2 + TILE_SIZE) / TILE_SIZE));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const kind = tileAt(DISTRICT, x, y);
        if (kind && !isPlayerPassableTile(kind)) {
          const bounds = solidBoundsForTile(kind);
          solids.push(bounds ? { x, y, kind, bounds } : { x, y, kind });
        }
      }
    }

    const time = this.clock.time;
    this.debug.setSnapshot({
      fps: this.fps,
      phase: this.phase,
      clock: `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`,
      camera: { x: camera.x, y: camera.y },
      hitStop: this.hitStop,
      buffer: this.attackBuffer.active ? this.attackBuffer.time.toFixed(2) : '-',
      player: {
        pos: { x: player.pos.x, y: player.pos.y },
        radius: player.radius,
        state: player.visualState,
        frame: player.animationFrame,
        speed,
        maxSpeed: PLAYER_CONFIG.speed,
        health: player.health.current,
        maxHealth: player.health.max,
        hunger: player.hunger.current,
        maxHunger: player.hunger.max,
        velocity,
        weapon: player.currentWeapon.name,
        ammo: player.inventory.ammo,
      },
      enemies: this.enemies
        .filter((enemy) => !enemy.isKilled)
        .map((enemy) => ({
          pos: { x: enemy.pos.x, y: enemy.pos.y },
          radius: enemy.radius,
          state: enemy.state.current,
          frame: enemy.animationFrame,
          speed: enemy.speed,
          maxSpeed: enemy.speed,
          health: enemy.health.current,
          maxHealth: enemy.health.max,
        })),
      barricades: [...this.barricades.values()].map((barricade) => ({
        pos: { x: barricade.pos.x, y: barricade.pos.y },
        health: barricade.health,
        maxHealth: barricade.maxHealth,
      })),
      solids,
    });
  }

  private updateHud(): void {
    const time = this.clock.time;
    const state: HudState = {
      health: this.player.health.current,
      maxHealth: this.player.health.max,
      hunger: this.player.hunger.current,
      maxHunger: this.player.hunger.max,
      ammo: this.player.inventory.ammo,
      weapon: this.player.currentWeapon.name,
      wood: this.player.inventory.wood,
      bandages: this.player.inventory.bandages,
      food: this.player.inventory.food,
      time: `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`,
      phase: this.modifiers.label,
      prompt: this.phase === 'playing' && !this.dialogue.active ? this.prompt : '',
      message: this.messageTimer > 0 && !this.dialogue.active ? this.message : '',
      kills: this.kills,
      enemies: countAlive(this.enemies),
      barricades: this.barricades.size,
      nightProgress: this.clock.phase === 'night' ? this.clock.nightProgress : 0,
    };
    this.hud.setState(state);
  }

  private updateMessage(dt: number): void {
    if (this.messageTimer <= 0) return;
    this.messageTimer -= dt;
    if (this.messageTimer <= 0) this.message = '';
  }

  private notify(text: string, duration = 2): void {
    this.message = text;
    this.messageTimer = duration;
  }

  private startPressed(): boolean {
    const keyboard = this.game.input.keyboard;
    const pad = this.activePad();
    return (
      keyboard.wasPressed(Keys.Enter) ||
      keyboard.wasPressed(Keys.Space) ||
      Boolean(pad?.wasButtonPressed(Buttons.Start)) ||
      Boolean(pad?.wasButtonPressed(Buttons.Face1))
    );
  }

  private restartPressed(): boolean {
    const keyboard = this.game.input.keyboard;
    const pad = this.activePad();
    return (
      keyboard.wasPressed(Keys.Enter) ||
      keyboard.wasPressed(Keys.KeyR) ||
      Boolean(pad?.wasButtonPressed(Buttons.Start))
    );
  }

  private endGame(victory: boolean): void {
    if (this.phase === 'victory' || this.phase === 'defeat') return;
    this.phase = victory ? 'victory' : 'defeat';
    this.endDialogue();
    const stats = this.stats();
    this.overlay.show(victory ? 'victory' : 'defeat', stats);
    if (victory) this.bus.emit('game:victory', { elapsed: this.clock.elapsed });
    else this.bus.emit('game:defeat', { elapsed: this.clock.elapsed });
  }

  private stats(): EndStats {
    const time = this.clock.time;
    return {
      time: `${String(time.hour).padStart(2, '0')}:${String(time.minute).padStart(2, '0')}`,
      kills: this.kills,
      enemies: countAlive(this.enemies),
      barricades: this.barricades.size,
    };
  }

  private restart(): void {
    window.location.reload();
  }

  getPlayerForTests(): Player {
    return this.player;
  }

  getClockForTests(): GameClock {
    return this.clock;
  }

  getEnemiesForTests(): readonly Enemy[] {
    return this.enemies;
  }

  getBarricadesForTests(): ReadonlyMap<string, Barricade> {
    return this.barricades;
  }

  getWeaponIdForTests(): WeaponId {
    return this.player.weapon;
  }
}
