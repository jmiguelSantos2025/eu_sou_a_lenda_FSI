import { Actor, CollisionType, Vector } from 'excalibur';
import { normalize, type Vec2 } from '../core/math';
import { sweepPoint } from '../systems/collision';
import { projectileGraphic } from '../graphics/sprites';

export class Projectile extends Actor {
  readonly radius = 2;
  readonly damage: number;
  private readonly direction: Vec2;
  private readonly speed: number;
  private life = 1.15;
  wasBlocked = false;

  constructor(pos: Vec2, direction: Vec2, speed: number, damage: number) {
    super({
      pos: new Vector(pos.x, pos.y),
      z: pos.y + 1,
      collisionType: CollisionType.PreventCollision,
    });
    this.direction = normalize(direction);
    this.speed = speed;
    this.damage = damage;
    this.rotation = Math.atan2(this.direction.y, this.direction.x);
    this.graphics.use(projectileGraphic());
  }

  tick(dt: number, blocked: (pos: Vec2) => boolean): void {
    if (this.isKilled) return;
    const result = sweepPoint(
      { x: this.pos.x, y: this.pos.y },
      { x: this.direction.x * this.speed * dt, y: this.direction.y * this.speed * dt },
      this.radius,
      blocked,
    );
    this.pos.x = result.pos.x;
    this.pos.y = result.pos.y;
    this.life -= dt;
    this.wasBlocked = result.blocked;
    this.z = this.pos.y;
    if (this.life <= 0 || result.blocked) this.kill();
  }
}
