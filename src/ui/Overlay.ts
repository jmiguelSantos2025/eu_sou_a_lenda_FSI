import { ScreenElement, Vector } from 'excalibur';
import type { Canvas } from 'excalibur';
import { VIEW_HEIGHT, VIEW_WIDTH } from '../data/config';
import { pixelGraphic } from '../graphics/sprites';
import { blinkVisible } from './blink';

export type OverlayMode = 'intro' | 'victory' | 'defeat';

export interface EndStats {
  time: string;
  kills: number;
  enemies: number;
  barricades: number;
}

export class Overlay extends ScreenElement {
  private mode: OverlayMode = 'intro';
  private stats: EndStats = { time: '06:00', kills: 0, enemies: 0, barricades: 0 };
  private readonly graphic: Canvas;
  private elapsed = 0;
  private blinkOn = true;

  constructor() {
    super({ pos: new Vector(0, 0), z: 30000 });
    this.graphic = pixelGraphic(VIEW_WIDTH, VIEW_HEIGHT, (ctx) => this.render(ctx));
    this.graphics.use(this.graphic);
    this.graphics.opacity = 1;
  }

  show(mode: OverlayMode, stats?: EndStats): void {
    this.mode = mode;
    if (stats) this.stats = stats;
    if (mode === 'intro') {
      this.elapsed = 0;
      this.blinkOn = true;
    }
    this.graphic.flagDirty();
    this.graphics.opacity = 1;
  }

  hide(): void {
    this.graphics.opacity = 0;
  }

  tick(dt: number): void {
    if (this.mode !== 'intro' || this.graphics.opacity === 0) return;
    this.elapsed += dt;
    const next = blinkVisible(this.elapsed);
    if (next === this.blinkOn) return;
    this.blinkOn = next;
    this.graphic.flagDirty();
  }

  get isHidden(): boolean {
    return this.graphics.opacity === 0;
  }

  private centerText(
    ctx: CanvasRenderingContext2D,
    text: string,
    y: number,
    font: string,
    color: string,
  ): void {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, VIEW_WIDTH / 2, y);
  }

  private render(ctx: CanvasRenderingContext2D): void {
    ctx.fillStyle = this.mode === 'intro' ? 'rgba(6,8,16,0.86)' : 'rgba(6,8,16,0.78)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textBaseline = 'top';

    if (this.mode === 'intro') {
      this.centerText(ctx, 'EU SOU A LENDA', 30, 'bold 18px monospace', '#e8e0c8');
      this.centerText(ctx, 'Sobreviva ate o amanhecer', 54, '9px monospace', '#b9a44c');
      this.centerText(
        ctx,
        'Explore de dia. Reforce a casa ao entardecer. Resista a noite.',
        72,
        '7px monospace',
        '#cfc6ae',
      );
      this.centerText(ctx, 'WASD/setas mover   ESPACO atacar', 92, '7px monospace', '#e8e0c8');
      this.centerText(ctx, 'E interagir/barricar   Q trocar arma', 103, '7px monospace', '#e8e0c8');
      this.centerText(ctx, 'H bandagem   F comida   ENTER comecar', 114, '7px monospace', '#e8e0c8');
      this.centerText(ctx, 'O dia termina em 4 minutos.', 134, '7px monospace', '#8f8875');
      if (this.blinkOn) this.centerText(ctx, 'PRESSIONE ENTER', 154, 'bold 9px monospace', '#f0e6b8');
      return;
    }

    if (this.mode === 'victory') {
      this.centerText(ctx, 'AMANHECEU', 34, 'bold 20px monospace', '#8fd07a');
      this.centerText(ctx, 'Voce sobreviveu a noite.', 62, '9px monospace', '#e8e0c8');
      this.centerText(
        ctx,
        `Tempo ${this.stats.time}   Abates ${this.stats.kills}`,
        84,
        '8px monospace',
        '#cfc6ae',
      );
      this.centerText(
        ctx,
        `Barreiras erguidas ${this.stats.barricades}`,
        96,
        '8px monospace',
        '#cfc6ae',
      );
    } else {
      this.centerText(ctx, 'VOCE MORREU', 34, 'bold 20px monospace', '#c8402f');
      this.centerText(ctx, 'A noite venceu desta vez.', 62, '9px monospace', '#e8e0c8');
      this.centerText(
        ctx,
        `Tempo ${this.stats.time}   Abates ${this.stats.kills}`,
        84,
        '8px monospace',
        '#cfc6ae',
      );
      this.centerText(
        ctx,
        `Vampiros restantes ${this.stats.enemies}`,
        96,
        '8px monospace',
        '#cfc6ae',
      );
    }

    this.centerText(ctx, 'ENTER ou R para reiniciar', 144, 'bold 9px monospace', '#f0e6b8');
  }
}
