import { describe, expect, it, vi } from 'vitest';
import { Music } from '../src/audio/music';

class FakeAudio {
  loop = false;
  volume = 1;
  muted = false;
  paused = true;
  preload = '';
  play = vi.fn(() => {
    this.paused = false;
    return Promise.resolve();
  });
  pause = vi.fn(() => {
    this.paused = true;
  });

  constructor(public readonly src: string) {}
}

describe('Music', () => {
  it('não falha quando Audio não está disponível', () => {
    const music = new Music('/music/terror.mp3', 0.28, () => null);
    expect(() => music.start()).not.toThrow();
    expect(music.isEnabled).toBe(true);
  });

  it('toca em loop, aplica volume e respeita o mute', () => {
    let created: FakeAudio | null = null;
    const music = new Music('/music/terror.mp3', 0.28, (src) => {
      created = new FakeAudio(src);
      return created as unknown as HTMLAudioElement;
    });

    music.start();
    expect(created).not.toBeNull();
    const audio = created as unknown as FakeAudio;
    expect(audio.src).toBe('/music/terror.mp3');
    expect(audio.loop).toBe(true);
    expect(audio.volume).toBe(0.28);
    expect(audio.play).toHaveBeenCalledTimes(1);

    music.setEnabled(false);
    expect(audio.muted).toBe(true);
    music.start();
    expect(audio.play).toHaveBeenCalledTimes(1);

    audio.pause();
    expect(audio.paused).toBe(true);
    music.setEnabled(true);
    expect(audio.muted).toBe(false);
    expect(audio.play).toHaveBeenCalledTimes(2);
  });
});
