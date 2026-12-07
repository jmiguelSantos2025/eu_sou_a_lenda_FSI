type AudioFactory = (src: string) => HTMLAudioElement | null;

function defaultAudioFactory(src: string): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  try {
    return new Audio(src);
  } catch {
    return null;
  }
}

export class Music {
  private audio: HTMLAudioElement | null = null;
  private enabled = true;

  constructor(
    private readonly src: string,
    private readonly volume = 0.3,
    private readonly createAudio: AudioFactory = defaultAudioFactory,
  ) {}

  get isEnabled(): boolean {
    return this.enabled;
  }

  start(): void {
    if (!this.enabled) return;
    const audio = this.ensureAudio();
    if (!audio || !audio.paused) return;
    void audio.play().catch(() => undefined);
  }

  stop(): void {
    this.audio?.pause();
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.audio) this.audio.muted = !enabled;
    if (enabled) this.start();
  }

  toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  private ensureAudio(): HTMLAudioElement | null {
    if (this.audio) return this.audio;
    try {
      const audio = this.createAudio(this.src);
      if (!audio) return null;
      audio.loop = true;
      audio.volume = this.volume;
      audio.preload = 'auto';
      this.audio = audio;
      return audio;
    } catch {
      return null;
    }
  }
}

export const MUSIC_SRC = `${import.meta.env.BASE_URL}music/terror.mp3`;

export const music = new Music(MUSIC_SRC, 0.28);
