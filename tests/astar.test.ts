import { describe, expect, it } from 'vitest';
import { findPath, type PassableFn } from '../src/core/astar';

const open: PassableFn = () => true;

describe('A*', () => {
  it('retorna caminho reto em grid aberto', () => {
    const path = findPath({ x: 0, y: 0 }, { x: 3, y: 0 }, open, 10, 10);
    expect(path).toEqual([
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 0 },
    ]);
  });

  it('retorna vazio quando já está no destino', () => {
    expect(findPath({ x: 2, y: 2 }, { x: 2, y: 2 }, open, 10, 10)).toEqual([]);
  });

  it('desvia de parede', () => {
    const blocked = new Set(['2,1', '2,2', '2,3']);
    const passable: PassableFn = (x, y) => !blocked.has(`${x},${y}`);
    const path = findPath({ x: 0, y: 2 }, { x: 4, y: 2 }, passable, 6, 6);
    expect(path).not.toBeNull();
    expect(path?.length).toBeGreaterThan(4);
    expect(path?.some((p) => blocked.has(`${p.x},${p.y}`))).toBe(false);
    expect(path?.at(-1)).toEqual({ x: 4, y: 2 });
  });

  it('retorna null sem caminho', () => {
    const passable: PassableFn = (x) => x !== 2;
    expect(findPath({ x: 0, y: 2 }, { x: 4, y: 2 }, passable, 6, 6)).toBeNull();
  });

  it('respeita destino bloqueado e fora do grid', () => {
    expect(findPath({ x: 0, y: 0 }, { x: 5, y: 5 }, open, 5, 5)).toBeNull();
    expect(findPath({ x: 0, y: 0 }, { x: 1, y: 1 }, () => false, 5, 5)).toBeNull();
  });
});
