import { describe, expect, it } from 'vitest';
import { StateMachine } from '../src/components/state-machine';

type States = 'idle' | 'walk' | 'attack' | 'dead';

describe('StateMachine', () => {
  it('chama enter/exit e update do estado atual', () => {
    const calls: string[] = [];
    const machine = new StateMachine<Record<string, never>, States>('idle', {
      idle: {
        enter: () => calls.push('enter idle'),
        exit: () => calls.push('exit idle'),
        update: () => calls.push('update idle'),
      },
      walk: {
        enter: () => calls.push('enter walk'),
        exit: () => calls.push('exit walk'),
      },
    }, {});
    machine.update(0.1);
    machine.transition('walk');
    machine.update(0.1);
    machine.transition('walk');
    expect(calls).toEqual(['enter idle', 'update idle', 'exit idle', 'enter walk']);
    expect(machine.is('walk')).toBe(true);
    expect(machine.is('idle', 'dead')).toBe(false);
  });

  it('permite transição para estado sem handlers', () => {
    const machine = new StateMachine<unknown, States>('idle', {}, {});
    machine.transition('dead');
    expect(machine.current).toBe('dead');
    expect(() => machine.update(0.1)).not.toThrow();
  });
});
