import { Actor, CollisionType, Vector } from 'excalibur';
import { ITEMS, type ItemDef, type ItemKind } from '../data/items';
import { pickupGraphic } from '../graphics/sprites';
import type { Vec2 } from '../core/math';

export class Pickup extends Actor {
  readonly def: ItemDef;
  collected = false;
  private time = 0;
  private bob = 0;

  constructor(pos: Vec2, public readonly kind: ItemKind) {
    super({
      pos: new Vector(pos.x, pos.y),
      z: pos.y,
      collisionType: CollisionType.PreventCollision,
    });
    this.def = ITEMS[kind];
    this.graphics.use(pickupGraphic(kind, 0));
  }

  tick(dt: number): void {
    this.time += dt;
    const bob = Math.sin(this.time * 4) > 0 ? 1 : 0;
    if (bob !== this.bob) {
      this.bob = bob;
      this.graphics.use(pickupGraphic(this.kind, bob));
    }
    this.z = this.pos.y;
  }

  collect(): ItemDef {
    this.collected = true;
    this.kill();
    return this.def;
  }
}
