import { describe, expect, it, vi } from 'vitest';
import { SFX_RECIPES, Sfx } from '../src/audio/sfx';

function fakeContext(state: AudioContextState = 'running') {
  let starts = 0;
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  });
  const resume = vi.fn(() => Promise.resolve());
  const context = {
    state,
    currentTime: 0,
    sampleRate: 44100,
    destination: {},
    createGain: () => ({ gain: param(), connect: vi.fn() }),
    createOscillator: () => ({
      type: 'sine',
      frequency: param(),
      connect: vi.fn(),
      start: vi.fn(() => {
        starts++;
      }),
      stop: vi.fn(),
    }),
    createBuffer: (_channels: number, length: number, _sampleRate: number) => ({
      getChannelData: () => new Float32Array(length),
    }),
    createBufferSource: () => ({
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }),
    createBiquadFilter: () => ({
      type: 'bandpass',
      frequency: param(),
      Q: param(),
      connect: vi.fn(),
    }),
    resume,
  } as unknown as AudioContext;

  return { context, resume, starts: () => starts };
}

describe('Sfx', () => {
  it('não falha quando Web Audio não está disponível', () => {
    const audio = new Sfx(() => null);
    expect(() => audio.play('shot')).not.toThrow();
    expect(audio.isEnabled).toBe(true);
  });

  it('toca osciladores e respeita o mute', () => {
    const { context, starts } = fakeContext();
    const audio = new Sfx(() => context);

    audio.play('pickup');
    expect(starts()).toBeGreaterThan(0);

    const beforeMute = starts();
    audio.setEnabled(false);
    audio.play('shot');
    expect(starts()).toBe(beforeMute);
    expect(audio.isEnabled).toBe(false);
  });

  it('retoma o contexto suspenso no unlock', () => {
    const { context, resume } = fakeContext('suspended');
    const audio = new Sfx(() => context);

    audio.unlock();
    expect(resume).toHaveBeenCalled();
  });

  it('mantém as receitas principais', () => {
    expect(SFX_RECIPES.shot.noises?.length).toBeGreaterThan(0);
    expect(SFX_RECIPES.melee.tones?.length).toBeGreaterThan(0);
    expect(SFX_RECIPES.pickup.tones?.length).toBeGreaterThan(0);
    expect(SFX_RECIPES.victory.tones?.length).toBeGreaterThan(0);
    expect(SFX_RECIPES.defeat.tones?.length).toBeGreaterThan(0);
  });
});
