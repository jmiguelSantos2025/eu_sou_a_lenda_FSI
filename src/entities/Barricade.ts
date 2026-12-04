import { Actor, CollisionType, Vector } from 'excalibur';
import type { GridPoint } from '../core/astar';
import type { Vec2 } from '../core/math';
import { barricadeGraphic } from '../graphics/sprites';

export class Barricade extends Actor {
  readonly maxHealth = 120;
  health = 120;
  readonly radius = 8;

  constructor(
    public readonly tile: GridPoint,
    pos: Vec2,
  ) {
    super({
      pos: new Vector(pos.x, pos.y),
      z: pos.y,
      collisionType: CollisionType.PreventCollision,
    });
    this.graphics.use(barricadeGraphic(1));
  }

  get ratio(): number {
    return this.health / this.maxHealth;
  }

  get destroyed(): boolean {
    return this.health <= 0;
  }

  damage(amount: number): boolean {
    if (this.destroyed) return true;
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) {
      this.kill();
      return true;
    }
    this.graphics.use(barricadeGraphic(this.ratio));
    return false;
  }
}
