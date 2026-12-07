import { describe, expect, it } from 'vitest';
import {
  INTERACT_PADDING,
  NPC_INTERACT_PADDING,
  withinInteractRange,
} from '../src/systems/interaction';

const origin = { x: 0, y: 0 };

describe('hitboxes de interacao', () => {
  it('alcanca item/barricada a 16 px e nao a 17 px', () => {
    expect(withinInteractRange(origin, { x: 16, y: 0 })).toBe(true);
    expect(withinInteractRange(origin, { x: 17, y: 0 })).toBe(false);
    expect(INTERACT_PADDING).toBe(2);
  });

  it('da um pouco mais de folga para conversar com NPC', () => {
    expect(withinInteractRange(origin, { x: 18, y: 0 }, NPC_INTERACT_PADDING)).toBe(true);
    expect(withinInteractRange(origin, { x: 19, y: 0 }, NPC_INTERACT_PADDING)).toBe(false);
  });
});
