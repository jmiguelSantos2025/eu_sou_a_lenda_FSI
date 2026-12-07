import { describe, expect, it } from 'vitest';
import { blinkVisible } from '../src/ui/blink';

describe('blink da intro', () => {
  it('alterna com o tempo do jogo, sem depender de redraw externo', () => {
    expect(blinkVisible(0)).toBe(true);
    expect(blinkVisible(0.5)).toBe(false);
    expect(blinkVisible(0.95)).toBe(true);
    expect(blinkVisible(1.4)).toBe(false);
  });
});
