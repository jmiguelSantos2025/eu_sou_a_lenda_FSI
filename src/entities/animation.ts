import type { Vec2 } from '../core/math';
import { TUNING } from '../data/tuning';
import { facingFromVector, type FacingDir } from '../graphics/sprites';

export interface AnimationInput {
  state: string;
  velocity: Vec2;
  facing: Vec2;
  maxSpeed: number;
  attacking?: boolean;
  sleeping?: boolean;
}

export interface AnimationSnapshot {
  state: string;
  dir: FacingDir;
  flipX: boolean;
  frame: number;
  speedRatio: number;
}

const IDLE: AnimationSnapshot = {
  state: 'idle',
  dir: 'down',
  flipX: false,
  frame: 0,
  speedRatio: 0,
};

export class AnimationController {
  private snapshotValue: AnimationSnapshot = { ...IDLE };
  private walkPhase = 0;
  private idlePhase = 0;
  private sleepPhase = 0;
  private transitionsCount = 0;
  private lastState = 'idle';

  update(dt: number, input: AnimationInput): AnimationSnapshot {
    const speed = Math.hypot(input.velocity.x, input.velocity.y);
    const speedRatio = input.maxSpeed > 0 ? Math.min(1, speed / input.maxSpeed) : 0;

    let state: string;
    if (input.state === 'dead') state = 'dead';
    else if (input.state === 'hurt') state = 'hurt';
    else if (input.attacking || input.state === 'attack') state = 'attack';
    else if (input.sleeping || input.state === 'sleeping') state = 'sleeping';
    else if (speed > 1) state = 'walk';
    else state = 'idle';

    const direction = speed > 1 ? input.velocity : input.facing;
    const dir = facingFromVector(direction.x, direction.y);
    const flipX = dir === 'side' && direction.x < 0;

    let frame = 0;
    if (state === 'walk') {
      this.walkPhase += (dt * speedRatio) / TUNING.animation.playerWalkFrame;
      frame = Math.floor(this.walkPhase) % TUNING.animation.playerWalkFrames;
      this.idlePhase = 0;
      this.sleepPhase = 0;
    } else if (state === 'sleeping') {
      this.sleepPhase += dt / TUNING.animation.sleepBreath;
      frame = Math.floor(this.sleepPhase) % 2;
      this.walkPhase = 0;
      this.idlePhase = 0;
    } else if (state === 'idle') {
      this.idlePhase += dt / TUNING.animation.idleBreath;
      frame = Math.floor(this.idlePhase) % 2;
      this.walkPhase = 0;
      this.sleepPhase = 0;
    } else {
      this.walkPhase = 0;
      this.idlePhase = 0;
      this.sleepPhase = 0;
    }

    if (state !== this.lastState) {
      this.transitionsCount++;
      this.lastState = state;
    }

    this.snapshotValue = { state, dir, flipX, frame, speedRatio };
    return this.snapshotValue;
  }

  get snapshot(): AnimationSnapshot {
    return this.snapshotValue;
  }

  get transitions(): number {
    return this.transitionsCount;
  }
}
