import { describe, expect, it } from 'vitest';
import { playerAttackPose, playerWalkPose } from '../src/graphics/sprites';

describe('poses visiveis do jogador', () => {
  it('anda em quatro poses distintas com passo e corpo', () => {
    const poses = [0, 1, 2, 3].map((frame) => playerWalkPose(frame));
    expect(new Set(poses.map((pose) => JSON.stringify(pose))).size).toBe(4);
    expect(poses.some((pose) => pose.bob < 0)).toBe(true);
    const legs = poses.map(
      (pose) => `${pose.leftLegY}:${pose.leftLegHeight}/${pose.rightLegY}:${pose.rightLegHeight}`,
    );
    expect(new Set(legs).size).toBeGreaterThanOrEqual(3);
  });

  it('ataque tem windup, golpe e recuperacao', () => {
    const windup = playerAttackPose(0.1);
    const strike = playerAttackPose(0.5);
    const recover = playerAttackPose(0.9);
    expect(windup.armReach).toBeLessThan(strike.armReach);
    expect(recover.armReach).toBeLessThan(strike.armReach);
    expect(strike.flash).toBe(true);
    expect(new Set([windup, strike, recover].map((pose) => JSON.stringify(pose))).size).toBe(3);
  });
});
