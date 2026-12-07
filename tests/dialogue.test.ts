import { describe, expect, it } from 'vitest';
import { DialogueController } from '../src/systems/dialogue';

describe('dialogo', () => {
  it('avanca linha por linha e encerra na ultima', () => {
    const dialogue = new DialogueController();
    dialogue.start(['primeira', 'segunda']);
    expect(dialogue.active).toBe(true);
    expect(dialogue.line).toBe('primeira');
    expect(dialogue.isLast).toBe(false);
    expect(dialogue.advance()).toBe(true);
    expect(dialogue.line).toBe('segunda');
    expect(dialogue.isLast).toBe(true);
    expect(dialogue.advance()).toBe(false);
    expect(dialogue.active).toBe(false);
  });

  it('nao ativa com lista vazia', () => {
    const dialogue = new DialogueController();
    dialogue.start([]);
    expect(dialogue.active).toBe(false);
    expect(dialogue.advance()).toBe(false);
  });
});
