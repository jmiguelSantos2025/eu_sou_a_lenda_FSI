import { ScreenElement, Vector } from 'excalibur';
import type { Canvas } from 'excalibur';
import { VIEW_HEIGHT, VIEW_WIDTH } from '../data/config';
import { pixelGraphic } from '../graphics/sprites';

export interface DialogueView {
  name: string;
  role: string;
  text: string;
  hint: string;
}

function panel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  ctx.fillStyle = 'rgba(10,12,20,0.9)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(232,224,200,0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export class DialogueBox extends ScreenElement {
  private view: DialogueView | null = null;
  private readonly graphic: Canvas;

  constructor() {
    super({ pos: new Vector(0, 0), z: 25000 });
    this.graphic = pixelGraphic(VIEW_WIDTH, VIEW_HEIGHT, (ctx) => this.render(ctx));
    this.graphics.use(this.graphic);
    this.graphics.opacity = 0;
  }

  show(view: DialogueView): void {
    this.view = view;
    this.graphic.flagDirty();
    this.graphics.opacity = 1;
  }

  hide(): void {
    this.view = null;
    this.graphics.opacity = 0;
  }

  get visible(): boolean {
    return this.view !== null;
  }

  private render(ctx: CanvasRenderingContext2D): void {
    const view = this.view;
    if (!view) return;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    panel(ctx, 6, 126, VIEW_WIDTH - 12, VIEW_HEIGHT - 132);
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = '#f0e6b8';
    ctx.fillText(view.name, 12, 128);
    ctx.font = '6px monospace';
    ctx.fillStyle = '#8f8875';
    ctx.fillText(view.role.toUpperCase(), 12, 136);
    ctx.font = '7px monospace';
    ctx.fillStyle = '#e8e0c8';
    const lines = wrap(ctx, view.text, VIEW_WIDTH - 30);
    for (let i = 0; i < lines.length && i < 3; i++) {
      ctx.fillText(lines[i]!, 12, 145 + i * 8);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = '#b9a44c';
    ctx.fillText(view.hint, VIEW_WIDTH - 12, 169);
  }
}
