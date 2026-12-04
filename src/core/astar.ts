export interface GridPoint {
  x: number;
  y: number;
}

export type PassableFn = (x: number, y: number) => boolean;

interface Node {
  x: number;
  y: number;
  g: number;
  f: number;
}

const key = (x: number, y: number, width: number): number => y * width + x;

const heuristic = (ax: number, ay: number, bx: number, by: number): number =>
  Math.abs(ax - bx) + Math.abs(ay - by);

export function findPath(
  start: GridPoint,
  goal: GridPoint,
  passable: PassableFn,
  width: number,
  height: number,
  maxExpanded = 6000,
): GridPoint[] | null {
  if (start.x === goal.x && start.y === goal.y) return [];
  if (goal.x < 0 || goal.y < 0 || goal.x >= width || goal.y >= height) return null;
  if (!passable(goal.x, goal.y)) return null;

  const size = width * height;
  const gScore = new Float64Array(size).fill(Infinity);
  const fScore = new Float64Array(size).fill(Infinity);
  const cameFrom = new Int32Array(size).fill(-1);
  const closed = new Uint8Array(size);
  const open: Node[] = [];

  const startKey = key(start.x, start.y, width);
  gScore[startKey] = 0;
  fScore[startKey] = heuristic(start.x, start.y, goal.x, goal.y);
  open.push({ x: start.x, y: start.y, g: 0, f: fScore[startKey] as number });

  let expanded = 0;
  const neighbors: ReadonlyArray<readonly [number, number]> = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (open.length > 0) {
    let bestIndex = 0;
    for (let i = 1; i < open.length; i++) {
      const candidate = open[i] as Node;
      const best = open[bestIndex] as Node;
      if (candidate.f < best.f || (candidate.f === best.f && candidate.g < best.g)) {
        bestIndex = i;
      }
    }
    const current = open.splice(bestIndex, 1)[0] as Node;
    const currentKey = key(current.x, current.y, width);
    if (closed[currentKey]) continue;
    closed[currentKey] = 1;

    if (current.x === goal.x && current.y === goal.y) {
      const path: GridPoint[] = [];
      let cursor = currentKey;
      while (cursor !== -1 && cursor !== startKey) {
        path.push({ x: cursor % width, y: Math.floor(cursor / width) });
        cursor = cameFrom[cursor] as number;
      }
      path.reverse();
      return path;
    }

    expanded++;
    if (expanded > maxExpanded) return null;

    for (const [dx, dy] of neighbors) {
      const nx = current.x + dx;
      const ny = current.y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      if (!passable(nx, ny)) continue;
      const nKey = key(nx, ny, width);
      if (closed[nKey]) continue;
      const tentativeG = current.g + 1;
      if (tentativeG >= (gScore[nKey] as number)) continue;
      cameFrom[nKey] = currentKey;
      gScore[nKey] = tentativeG;
      const f = tentativeG + heuristic(nx, ny, goal.x, goal.y);
      fScore[nKey] = f;
      open.push({ x: nx, y: ny, g: tentativeG, f });
    }
  }

  return null;
}
