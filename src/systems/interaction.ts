import type { Vec2 } from '../core/math';
import { PLAYER_CONFIG } from '../data/difficulty';

export const INTERACT_PADDING = 2;
export const NPC_INTERACT_PADDING = 4;

export function withinInteractRange(
  from: Vec2,
  to: Vec2,
  padding = INTERACT_PADDING,
  radius = PLAYER_CONFIG.interactRadius,
): boolean {
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  const max = radius + padding;
  return dx * dx + dy * dy <= max * max;
}
