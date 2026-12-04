import { Actor, CollisionType, Vector } from 'excalibur';
import type { Canvas } from 'excalibur';
import { VIEW_HEIGHT, VIEW_WIDTH } from '../data/config';
import { pixelGraphic } from '../graphics/sprites';

export interface LightSource {
  x: number;
  y: number;
  radius: number;
  strength: number;
}

export class LightingOverlay extends Actor {
  private alpha = 0;
  private lights: LightSource[] = [];
  private readonly graphic: Canvas;

  constructor() {
    super({
      pos: new Vector(VIEW_WIDTH / 2, VIEW_HEIGHT / 2),
      z: 9000,
      collisionType: CollisionType.PreventCollision,
    });
    this.graphic = pixelGraphic(VIEW_WIDTH, VIEW_HEIGHT, (ctx) => this.render(ctx));
    this.graphics.use(this.graphic);
  }

  setFrame(alpha: number, lights: LightSource[]): void {
    this.alpha = alpha;
    this.lights = lights;
    this.graphic.flagDirty();
  }

  private render(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    if (this.alpha <= 0.01) return;
    ctx.fillStyle = `rgba(8,10,26,${this.alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.globalCompositeOperation = 'destination-out';
    for (const light of this.lights) {
      if (
        light.x < -light.radius ||
        light.y < -light.radius ||
        light.x > VIEW_WIDTH + light.radius ||
        light.y > VIEW_HEIGHT + light.radius
      ) {
        continue;
      }
      const gradient = ctx.createRadialGradient(light.x, light.y, 0, light.x, light.y, light.radius);
      gradient.addColorStop(0, `rgba(0,0,0,${light.strength})`);
      gradient.addColorStop(0.65, `rgba(0,0,0,${light.strength * 0.55})`);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}
