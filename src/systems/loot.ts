import type { Vec2 } from '../core/math';

export function findDropPosition(
  origin: Vec2,
  nextOffset: () => Vec2,
  tileSize: number,
  passable: (tileX: number, tileY: number) => boolean,
  attempts = 12,
): Vec2 | null {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const offset = nextOffset();
    const point = { x: origin.x + offset.x, y: origin.y + offset.y };
    if (passable(Math.floor(point.x / tileSize), Math.floor(point.y / tileSize))) {
      return point;
    }
  }
  const originTile = {
    x: Math.floor(origin.x / tileSize),
    y: Math.floor(origin.y / tileSize),
  };
  return passable(originTile.x, originTile.y) ? { ...origin } : null;
}
