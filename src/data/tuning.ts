export const TUNING = {
  player: {
    maxSpeed: 62,
    accelTime: 0.12,
    decelTime: 0.09,
    attackSpeedScale: 0.45,
    walkThreshold: 4,
  },
  camera: {
    elasticity: 0.12,
    friction: 0.86,
    shake: {
      hit: 2,
      hurt: 4,
      shot: 1.5,
      duration: 0.12,
    },
  },
  input: {
    buffer: 0.12,
  },
  juice: {
    hitStop: 0.045,
    recoil: 2,
  },
  animation: {
    playerWalkFrame: 0.14,
    playerWalkFrames: 4,
    enemyWalkFrame: 0.18,
    idleBreath: 1.2,
    sleepBreath: 0.9,
  },
} as const;
