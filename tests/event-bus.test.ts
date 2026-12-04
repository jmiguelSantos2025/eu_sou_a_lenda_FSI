import { describe, expect, it, vi } from 'vitest';
import { EventBus } from '../src/core/event-bus';

interface TestEvents extends Record<string, unknown> {
  ping: { value: number };
  pong: { text: string };
}

describe('EventBus', () => {
  it('entrega payloads para inscritos', () => {
    const bus = new EventBus<TestEvents>();
    const handler = vi.fn();
    bus.on('ping', handler);
    bus.emit('ping', { value: 7 });
    expect(handler).toHaveBeenCalledWith({ value: 7 });
  });

  it('remove inscrição via retorno e via off', () => {
    const bus = new EventBus<TestEvents>();
    const a = vi.fn();
    const b = vi.fn();
    const unsubscribe = bus.on('ping', a);
    bus.on('ping', b);
    unsubscribe();
    bus.off('ping', b);
    bus.emit('ping', { value: 1 });
    expect(a).not.toHaveBeenCalled();
    expect(b).not.toHaveBeenCalled();
  });

  it('não vaza entre eventos', () => {
    const bus = new EventBus<TestEvents>();
    const handler = vi.fn();
    bus.on('ping', handler);
    bus.emit('pong', { text: 'x' });
    expect(handler).not.toHaveBeenCalled();
  });
});
