import { Actor, CollisionType, Vector } from 'excalibur';
import type { Vec2 } from '../core/math';
import type { StoryNpcDef } from '../data/story';
import { npcGraphic } from '../graphics/sprites';

export class Npc extends Actor {
  talked = false;
  private time = 0;
  private frame = 0;

  constructor(
    public readonly def: StoryNpcDef,
    pos: Vec2,
  ) {
    super({
      pos: new Vector(pos.x, pos.y),
      z: pos.y,
      collisionType: CollisionType.PreventCollision,
    });
    this.graphics.use(npcGraphic(this.def.palette, 0));
  }

  tick(dt: number): void {
    this.time += dt;
    const frame = Math.floor(this.time / 0.9) % 2;
    if (frame !== this.frame) {
      this.frame = frame;
      this.graphics.use(npcGraphic(this.def.palette, frame));
    }
    this.z = this.pos.y;
  }
}
