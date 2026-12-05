import { describe, expect, it } from 'vitest';
import { AnimationController, type AnimationInput } from '../src/entities/animation';

const base: AnimationInput = {
  state: 'idle',
  velocity: { x: 0, y: 0 },
  facing: { x: 1, y: 0 },
  maxSpeed: 62,
};

describe('animacao P1', () => {
  it('nao anda com velocidade zero', () => {
    const animation = new AnimationController();
    const snapshot = animation.update(1 / 60, { ...base, state: 'walk' });
    expect(snapshot.state).toBe('idle');
    expect(snapshot.frame).toBe(0);
  });

  it('usa a direcao do deslocamento real, nao do facing', () => {
    const animation = new AnimationController();
    const snapshot = animation.update(1 / 60, {
      ...base,
      state: 'walk',
      facing: { x: 1, y: 0 },
      velocity: { x: 0, y: -40 },
    });
    expect(snapshot.dir).toBe('up');
    expect(snapshot.flipX).toBe(false);
  });

  it('produz flip para a esquerda sem criar sprite lateral esquerdo', () => {
    const animation = new AnimationController();
    const snapshot = animation.update(1 / 60, {
      ...base,
      state: 'walk',
      velocity: { x: -40, y: 0 },
    });
    expect(snapshot.dir).toBe('side');
    expect(snapshot.flipX).toBe(true);
  });

  it('frame e proporcional a velocidade', () => {
    const fast = new AnimationController();
    const slow = new AnimationController();
    const fastInput = { ...base, state: 'walk', velocity: { x: 62, y: 0 } };
    const slowInput = { ...base, state: 'walk', velocity: { x: 31, y: 0 } };
    const fastFrames = [0, 1, 2, 3].map(() => fast.update(0.14, fastInput).frame);
    const slowFrames = [0, 1, 2, 3].map(() => slow.update(0.14, slowInput).frame);
    expect(fastFrames).toEqual([1, 2, 3, 0]);
    expect(slowFrames).toEqual([0, 1, 1, 2]);
  });

  it('ataque e dano tem prioridade sobre walk', () => {
    const animation = new AnimationController();
    expect(
      animation.update(1 / 60, {
        ...base,
        state: 'walk',
        velocity: { x: 62, y: 0 },
        attacking: true,
      }).state,
    ).toBe('attack');
    expect(
      animation.update(1 / 60, {
        ...base,
        state: 'walk',
        velocity: { x: 62, y: 0 },
        attacking: true,
        sleeping: false,
      }).state,
    ).toBe('attack');
  });

  it('dano vence ataque', () => {
    const animation = new AnimationController();
    const snapshot = animation.update(1 / 60, {
      ...base,
      state: 'hurt',
      velocity: { x: 62, y: 0 },
      attacking: true,
    });
    expect(snapshot.state).toBe('hurt');
  });

  it('inimigo dormindo respira por frame', () => {
    const animation = new AnimationController();
    const input = { ...base, state: 'sleeping', sleeping: true, maxSpeed: 38 };
    expect(animation.update(0.1, input).frame).toBe(0);
    expect(animation.update(0.9, input).frame).toBe(1);
  });

  it('conta transicoes apenas quando o estado muda', () => {
    const animation = new AnimationController();
    const walk = { ...base, state: 'walk', velocity: { x: 62, y: 0 } };
    animation.update(0.1, walk);
    animation.update(0.1, walk);
    expect(animation.transitions).toBe(1);
    animation.update(0.1, { ...base, state: 'idle' });
    expect(animation.transitions).toBe(2);
  });
});
