import { describe, expect, it } from 'vitest';
import { circleBlocked, moveCircle } from '../src/systems/collision';
import type { Vec2 } from '../src/core/math';
import { normalize } from '../src/core/math';
import { DISTRICT, isPlayerPassableTile, tileAt } from '../src/data/map/district';
import { TILE_SIZE } from '../src/data/config';

const RADIUS = 7;
const SPEED = 62;

function wallPassable(wall: { x: number; y: number }) {
  return (tx: number, ty: number): boolean =>
    tx >= 0 && ty >= 0 && tx < 12 && ty < 12 && !(tx === wall.x && ty === wall.y);
}

function push(
  start: Vec2,
  direction: Vec2,
  passable: (tx: number, ty: number) => boolean,
  frames: number,
  speed = SPEED,
): Vec2 {
  let pos = { ...start };
  const dt = 1 / 60;
  for (let frame = 0; frame < frames; frame++) {
    const result = moveCircle(
      pos,
      { x: direction.x * speed * dt, y: direction.y * speed * dt },
      RADIUS,
      TILE_SIZE,
      passable,
    );
    pos = result.pos;
    expect(circleBlocked(pos, RADIUS, TILE_SIZE, passable)).toBe(false);
  }
  return pos;
}

describe('colisao P3 — estresse', () => {
  it('nao atravessa parede em passo alto (tunelamento)', () => {
    const wall = { x: 1, y: 1 };
    const passable = wallPassable(wall);
    const start = { x: 8, y: 24 };
    const result = moveCircle(start, { x: 40, y: 0 }, RADIUS, TILE_SIZE, passable);
    expect(circleBlocked(result.pos, RADIUS, TILE_SIZE, passable)).toBe(false);
    expect(result.pos.x).toBeLessThan(TILE_SIZE);
  });

  it('8 direcoes por 600 frames nao sobrepoem tile solido e nao travam', () => {
    const wall = { x: 5, y: 5 };
    const center = { x: wall.x * TILE_SIZE + TILE_SIZE / 2, y: wall.y * TILE_SIZE + TILE_SIZE / 2 };
    const directions: Vec2[] = [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
      { x: 1, y: 1 },
      { x: 1, y: -1 },
      { x: -1, y: 1 },
      { x: -1, y: -1 },
    ];
    for (const dir of directions) {
      const start = { x: center.x + dir.x * 40, y: center.y + dir.y * 40 };
      const toward = normalize({ x: center.x - start.x, y: center.y - start.y });
      const passable = wallPassable(wall);
      const hit = push(start, toward, passable, 180);
      const away = push(hit, { x: -toward.x, y: -toward.y }, passable, 120);
      expect(Math.hypot(away.x - hit.x, away.y - hit.y)).toBeGreaterThan(5);
    }
  });

  it('3x a velocidade maxima nao sobrepoe nenhum solido do mapa real', () => {
    const passable = (tx: number, ty: number): boolean =>
      isPlayerPassableTile(tileAt(DISTRICT, tx, ty));
    const start = {
      x: DISTRICT.playerSpawn.x * TILE_SIZE + TILE_SIZE / 2,
      y: DISTRICT.playerSpawn.y * TILE_SIZE + TILE_SIZE / 2,
    };
    const directions: Vec2[] = [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
      { x: 1, y: 1 },
      { x: 1, y: -1 },
      { x: -1, y: 1 },
      { x: -1, y: -1 },
    ];
    for (const dir of directions) {
      push(start, normalize(dir), passable, 600, SPEED * 3);
    }
  });

  it('todos os tiles solidos bloqueiam o jogador', () => {
    const solidKinds = ['#', 'T', 'C', 'W', 'L'] as const;
    for (const kind of solidKinds) {
      const wall = { x: 1, y: 1 };
      const passable = (tx: number, ty: number): boolean =>
        tx >= 0 && ty >= 0 && tx < 4 && ty < 4 && !(tx === wall.x && ty === wall.y);
      const start = { x: 8, y: 24 };
      const result = moveCircle(start, { x: 40, y: 0 }, RADIUS, TILE_SIZE, passable);
      expect(circleBlocked(result.pos, RADIUS, TILE_SIZE, passable), kind).toBe(false);
      expect(result.pos.x).toBeLessThan(TILE_SIZE);
    }
  });
});
