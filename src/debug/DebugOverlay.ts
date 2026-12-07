import { ScreenElement, Vector } from 'excalibur';
import type { Canvas } from 'excalibur';
import type { Vec2 } from '../core/math';
import { VIEW_HEIGHT, VIEW_WIDTH } from '../data/config';
import { pixelGraphic } from '../graphics/sprites';

export interface DebugActor {
  pos: Vec2;
  radius: number;
  state: string;
  frame: number;
  speed: number;
  maxSpeed: number;
  health: number;
  maxHealth: number;
}

export interface DebugSnapshot {
  fps: number;
  phase: string;
  clock: string;
  camera: Vec2;
  hitStop: number;
  buffer: string;
  player: DebugActor & {
    velocity: Vec2;
    weapon: string;
    ammo: number;
    hunger: number;
    maxHunger: number;
  };
  enemies: DebugActor[];
  barricades: Array<{ pos: Vec2; health: number; maxHealth: number }>;
  solids: Array<{
    x: number;
    y: number;
    kind: string;
    bounds?: { x: number; y: number; width: number; height: number };
  }>;
}

const EMPTY: DebugSnapshot = {
  fps: 0,
  phase: 'intro',
  clock: '06:00',
  camera: { x: 0, y: 0 },
  hitStop: 0,
  buffer: '-',
  player: {
    pos: { x: 0, y: 0 },
    radius: 7,
    state: 'idle',
    frame: 0,
    speed: 0,
    maxSpeed: 62,
    health: 100,
    maxHealth: 100,
    velocity: { x: 0, y: 0 },
    weapon: 'fists',
    ammo: 0,
    hunger: 100,
    maxHunger: 100,
  },
  enemies: [],
  barricades: [],
  solids: [],
};

export class DebugOverlay extends ScreenElement {
  private snapshot: DebugSnapshot = EMPTY;
  private readonly graphic: Canvas;
  private visible = false;

  constructor() {
    super({ pos: new Vector(0, 0), z: 35000 });
    this.graphic = pixelGraphic(VIEW_WIDTH, VIEW_HEIGHT, (ctx) => this.render(ctx));
    this.graphics.use(this.graphic);
    this.graphics.opacity = 0;
  }

  get isVisible(): boolean {
    return this.visible;
  }

  toggle(): void {
    this.visible = !this.visible;
    this.graphics.opacity = this.visible ? 1 : 0;
    if (this.visible) this.graphic.flagDirty();
  }

  setSnapshot(snapshot: DebugSnapshot): void {
    if (!this.visible) return;
    this.snapshot = snapshot;
    this.graphic.flagDirty();
  }

  private screen(point: Vec2): Vec2 {
    return {
      x: Math.round(point.x - this.snapshot.camera.x + VIEW_WIDTH / 2),
      y: Math.round(point.y - this.snapshot.camera.y + VIEW_HEIGHT / 2),
    };
  }

  private render(ctx: CanvasRenderingContext2D): void {
    const s = this.snapshot;
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    for (const solid of s.solids) {
      const bounds = solid.bounds ?? { x: 0, y: 0, width: 16, height: 16 };
      const point = this.screen({
        x: solid.x * 16 + bounds.x,
        y: solid.y * 16 + bounds.y,
      });
      ctx.strokeStyle = 'rgba(214,72,60,0.42)';
      ctx.lineWidth = 1;
      ctx.strokeRect(point.x + 0.5, point.y + 0.5, bounds.width - 1, bounds.height - 1);
    }

    for (const barricade of s.barricades) {
      const point = this.screen(barricade.pos);
      ctx.strokeStyle = 'rgba(224,179,65,0.9)';
      ctx.beginPath();
      ctx.arc(point.x, point.y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const enemy of s.enemies) {
      const point = this.screen(enemy.pos);
      ctx.strokeStyle = 'rgba(220,80,60,0.9)';
      ctx.beginPath();
      ctx.arc(point.x, point.y, enemy.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    const player = this.screen(s.player.pos);
    ctx.strokeStyle = 'rgba(120,230,140,0.95)';
    ctx.beginPath();
    ctx.arc(player.x, player.y, s.player.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(player.x - 3, player.y);
    ctx.lineTo(player.x + 3, player.y);
    ctx.moveTo(player.x, player.y - 3);
    ctx.lineTo(player.x, player.y + 3);
    ctx.stroke();

    ctx.fillStyle = 'rgba(8,10,18,0.82)';
    ctx.fillRect(3, 3, 178, 62);
    ctx.strokeStyle = 'rgba(232,224,200,0.45)';
    ctx.strokeRect(3.5, 3.5, 177, 61);

    ctx.font = '5px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const lines = [
      `F1 DEBUG  FPS ${s.fps.toFixed(0)}  ${s.phase} ${s.clock}`,
      `POS ${s.player.pos.x.toFixed(1)},${s.player.pos.y.toFixed(1)} VEL ${s.player.velocity.x.toFixed(0)},${s.player.velocity.y.toFixed(0)}`,
      `STATE ${s.player.state} FRAME ${s.player.frame} SPD ${s.player.speed.toFixed(0)}/${s.player.maxSpeed}`,
      `WEAPON ${s.player.weapon} AMMO ${s.player.ammo} BUF ${s.buffer}`,
      `CAM ${s.camera.x.toFixed(0)},${s.camera.y.toFixed(0)} HITSTOP ${s.hitStop.toFixed(2)}`,
      `ENEMIES ${s.enemies.length} BARRICADES ${s.barricades.length} HP ${s.player.health}/${s.player.maxHealth} FOME ${s.player.hunger.toFixed(0)}/${s.player.maxHunger}`,
    ];
    lines.forEach((line, index) => {
      ctx.fillStyle = index === 0 ? '#f0e6b8' : '#d8d2c0';
      ctx.fillText(line, 6, 6 + index * 8);
    });
  }
}
