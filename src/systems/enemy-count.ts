export interface AliveLike {
  isDead: boolean;
  isKilled?: boolean;
}

export function countAlive(enemies: readonly AliveLike[]): number {
  return enemies.filter((enemy) => !enemy.isDead && !enemy.isKilled).length;
}
