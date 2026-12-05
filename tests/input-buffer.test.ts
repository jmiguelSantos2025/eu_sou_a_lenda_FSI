import { describe, expect, it } from 'vitest';
import { InputBuffer } from '../src/systems/input-buffer';

describe('buffer de input', () => {
  it('executa a acao quando ela fica disponivel', () => {
    const buffer = new InputBuffer();
    let ready = false;
    let executed = 0;
    buffer.press(0.12);
    expect(buffer.tryConsume(() => ready)).toBe(false);
    ready = true;
    buffer.tick(0.05);
    expect(buffer.tryConsume(() => {
      executed++;
      return true;
    })).toBe(true);
    expect(executed).toBe(1);
  });

  it('expira depois da janela', () => {
    const buffer = new InputBuffer();
    buffer.press(0.12);
    buffer.tick(0.2);
    expect(buffer.active).toBe(false);
    expect(buffer.tryConsume(() => true)).toBe(false);
  });
});
