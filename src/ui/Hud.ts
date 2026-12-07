import { ScreenElement, Vector } from 'excalibur';
import type { Canvas } from 'excalibur';
import { VIEW_HEIGHT, VIEW_WIDTH } from '../data/config';
import { pixelGraphic } from '../graphics/sprites';

export interface HudState {
  health: number;
  maxHealth: number;
  hunger: number;
  maxHunger: number;
  ammo: number;
  weapon: string;
  wood: number;
  bandages: number;
  food: number;
  time: string;
  phase: string;
  prompt: string;
  message: string;
  kills: number;
  enemies: number;
  barricades: number;
  nightProgress: number;
}

const EMPTY: HudState = {
  health: 100,
  maxHealth: 100,
  hunger: 100,
  maxHunger: 100,
  ammo: 0,
  weapon: 'Punhos',
  wood: 0,
  bandages: 0,
  food: 0,
  time: '06:00',
  phase: 'Dia',
  prompt: '',
  message: '',
  kills: 0,
  enemies: 0,
  barricades: 0,
  nightProgress: 0,
};

function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fill = 'rgba(10,12,20,0.72)',
): void {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(232,224,200,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

export class Hud extends ScreenElement {
  private state: HudState = { ...EMPTY };
  private readonly graphic: Canvas;

  constructor() {
    super({ pos: new Vector(0, 0), z: 20000 });
    this.graphic = pixelGraphic(VIEW_WIDTH, VIEW_HEIGHT, (ctx) => this.render(ctx));
    this.graphics.use(this.graphic);
  }

  setState(state: HudState): void {
    const changed = (Object.keys(state) as (keyof HudState)[]).some(
      (key) => this.state[key] !== state[key],
    );
    if (!changed) return;
    this.state = { ...state };
    this.graphic.flagDirty();
  }

  private render(ctx: CanvasRenderingContext2D): void {
    const s = this.state;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    panel(ctx, 6, 6, 118, 54);
    const ratio = s.maxHealth > 0 ? s.health / s.maxHealth : 0;
    ctx.fillStyle = '#20161a';
    ctx.fillRect(10, 10, 106, 6);
    ctx.fillStyle = ratio > 0.5 ? '#5aa84a' : ratio > 0.25 ? '#c9a33a' : '#c8402f';
    ctx.fillRect(10, 10, Math.round(106 * Math.max(0, ratio)), 6);
    ctx.strokeStyle = 'rgba(232,224,200,0.5)';
    ctx.strokeRect(10.5, 10.5, 105, 5);

    ctx.font = '7px monospace';
    ctx.fillStyle = '#e8e0c8';
    ctx.fillText(`VIDA ${Math.ceil(s.health)}/${s.maxHealth}`, 10, 18);

    const hungerRatio = s.maxHunger > 0 ? s.hunger / s.maxHunger : 0;
    ctx.fillStyle = '#20161a';
    ctx.fillRect(10, 27, 106, 5);
    ctx.fillStyle =
      hungerRatio > 0.5 ? '#c9a33a' : hungerRatio > 0.2 ? '#d98a3a' : '#c8402f';
    ctx.fillRect(10, 27, Math.round(106 * Math.max(0, hungerRatio)), 5);
    ctx.strokeStyle = 'rgba(232,224,200,0.5)';
    ctx.strokeRect(10.5, 27.5, 105, 4);
    ctx.fillStyle = s.hunger <= 0 ? '#c8402f' : '#e0b341';
    ctx.fillText(`FOME ${Math.ceil(s.hunger)}/${s.maxHunger}`, 10, 34);

    ctx.fillStyle = '#e0b341';
    ctx.fillText(`${s.weapon.toUpperCase()}  MUN ${s.ammo}`, 10, 42);
    ctx.fillStyle = '#b9a44c';
    ctx.fillText(`MAD ${s.wood}  BAND ${s.bandages}  COM ${s.food}`, 10, 50);

    panel(ctx, 220, 6, 94, 34);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e8e0c8';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(s.time, 310, 9);
    ctx.font = '7px monospace';
    ctx.fillStyle = s.phase === 'Noite' ? '#c8402f' : '#b9a44c';
    ctx.fillText(s.phase.toUpperCase(), 310, 23);
    if (s.nightProgress > 0) {
      ctx.fillStyle = '#20161a';
      ctx.fillRect(228, 32, 82, 4);
      ctx.fillStyle = '#c8402f';
      ctx.fillRect(228, 32, Math.round(82 * s.nightProgress), 4);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(232,224,200,0.75)';
    ctx.font = '7px monospace';
    ctx.fillText(`ABATES ${s.kills}  VIVOS ${s.enemies}  BARREIRAS ${s.barricades}`, 6, 64);

    if (s.message) {
      const width = Math.min(300, s.message.length * 5 + 16);
      panel(ctx, (VIEW_WIDTH - width) / 2, 120, width, 14, 'rgba(10,12,20,0.82)');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e8e0c8';
      ctx.font = 'bold 8px monospace';
      ctx.fillText(s.message, VIEW_WIDTH / 2, 123);
    }

    if (s.prompt) {
      const width = Math.min(310, s.prompt.length * 5 + 16);
      panel(ctx, (VIEW_WIDTH - width) / 2, 160, width, 14, 'rgba(10,12,20,0.85)');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f0e6b8';
      ctx.font = '8px monospace';
      ctx.fillText(s.prompt, VIEW_WIDTH / 2, 163);
    }
  }
}
