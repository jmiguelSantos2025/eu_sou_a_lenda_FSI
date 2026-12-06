export type SfxName =
  | 'shot'
  | 'melee'
  | 'hit'
  | 'hurt'
  | 'heal'
  | 'pickup'
  | 'barricade'
  | 'barricadeHit'
  | 'barricadeBreak'
  | 'enemyDie'
  | 'wave'
  | 'victory'
  | 'defeat'
  | 'dusk'
  | 'night'
  | 'dawn';

interface ToneSpec {
  freq: number;
  endFreq?: number;
  duration: number;
  type: OscillatorType;
  gain: number;
  delay?: number;
}

interface NoiseSpec {
  duration: number;
  gain: number;
  filter?: number;
  delay?: number;
}

interface SfxRecipe {
  tones?: readonly ToneSpec[];
  noises?: readonly NoiseSpec[];
}

export const SFX_RECIPES: Record<SfxName, SfxRecipe> = {
  shot: {
    tones: [{ freq: 170, endFreq: 55, duration: 0.09, type: 'square', gain: 0.11 }],
    noises: [{ duration: 0.08, gain: 0.16, filter: 900 }],
  },
  melee: {
    tones: [{ freq: 240, endFreq: 90, duration: 0.12, type: 'triangle', gain: 0.08 }],
    noises: [{ duration: 0.06, gain: 0.04, filter: 650 }],
  },
  hit: {
    tones: [{ freq: 130, endFreq: 60, duration: 0.08, type: 'square', gain: 0.07 }],
    noises: [{ duration: 0.06, gain: 0.11, filter: 1600 }],
  },
  hurt: {
    tones: [{ freq: 190, endFreq: 70, duration: 0.18, type: 'sawtooth', gain: 0.09 }],
  },
  heal: {
    tones: [
      { freq: 440, duration: 0.08, type: 'sine', gain: 0.06 },
      { freq: 660, duration: 0.1, type: 'sine', gain: 0.06, delay: 0.08 },
    ],
  },
  pickup: {
    tones: [
      { freq: 660, duration: 0.06, type: 'sine', gain: 0.05 },
      { freq: 880, duration: 0.06, type: 'sine', gain: 0.05, delay: 0.06 },
      { freq: 1100, duration: 0.08, type: 'sine', gain: 0.05, delay: 0.12 },
    ],
  },
  barricade: {
    tones: [{ freq: 100, endFreq: 48, duration: 0.11, type: 'triangle', gain: 0.08 }],
    noises: [{ duration: 0.09, gain: 0.11, filter: 320 }],
  },
  barricadeHit: {
    tones: [{ freq: 85, endFreq: 42, duration: 0.09, type: 'square', gain: 0.06 }],
    noises: [{ duration: 0.07, gain: 0.09, filter: 420 }],
  },
  barricadeBreak: {
    tones: [{ freq: 120, endFreq: 40, duration: 0.2, type: 'sawtooth', gain: 0.07 }],
    noises: [{ duration: 0.24, gain: 0.13, filter: 520 }],
  },
  enemyDie: {
    tones: [{ freq: 230, endFreq: 55, duration: 0.26, type: 'sawtooth', gain: 0.07 }],
    noises: [{ duration: 0.18, gain: 0.07, filter: 480 }],
  },
  wave: {
    tones: [
      { freq: 90, endFreq: 70, duration: 0.5, type: 'sawtooth', gain: 0.05 },
      { freq: 135, endFreq: 105, duration: 0.5, type: 'triangle', gain: 0.04, delay: 0.12 },
    ],
  },
  victory: {
    tones: [
      { freq: 523, duration: 0.12, type: 'triangle', gain: 0.07 },
      { freq: 659, duration: 0.12, type: 'triangle', gain: 0.07, delay: 0.12 },
      { freq: 784, duration: 0.12, type: 'triangle', gain: 0.07, delay: 0.24 },
      { freq: 1047, duration: 0.24, type: 'triangle', gain: 0.08, delay: 0.36 },
    ],
  },
  defeat: {
    tones: [
      { freq: 220, endFreq: 110, duration: 0.5, type: 'sawtooth', gain: 0.07 },
      { freq: 165, endFreq: 82, duration: 0.5, type: 'sawtooth', gain: 0.06, delay: 0.16 },
    ],
  },
  dusk: {
    tones: [
      { freq: 330, duration: 0.18, type: 'sine', gain: 0.05 },
      { freq: 262, duration: 0.2, type: 'sine', gain: 0.05, delay: 0.18 },
    ],
  },
  night: {
    tones: [
      { freq: 110, endFreq: 82, duration: 0.5, type: 'sine', gain: 0.05 },
      { freq: 55, endFreq: 41, duration: 0.6, type: 'triangle', gain: 0.04, delay: 0.08 },
    ],
  },
  dawn: {
    tones: [
      { freq: 523, duration: 0.18, type: 'sine', gain: 0.05 },
      { freq: 659, duration: 0.18, type: 'sine', gain: 0.05, delay: 0.18 },
      { freq: 784, duration: 0.24, type: 'sine', gain: 0.05, delay: 0.36 },
    ],
  },
};

const MASTER_VOLUME = 0.35;
const SILENCE = 0.0001;

type AudioContextCtor = new () => AudioContext;

interface AudioGlobal {
  AudioContext?: AudioContextCtor;
  webkitAudioContext?: AudioContextCtor;
}

function defaultCreateContext(): AudioContext | null {
  const scope = globalThis as unknown as AudioGlobal;
  const Ctor = scope.AudioContext ?? scope.webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export class Sfx {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;

  constructor(private readonly createContext: () => AudioContext | null = defaultCreateContext) {}

  get isEnabled(): boolean {
    return this.enabled;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.master) this.master.gain.value = enabled ? MASTER_VOLUME : 0;
  }

  toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  unlock(): void {
    const context = this.ensureContext();
    if (!context) return;
    if (context.state === 'suspended') {
      void context.resume().catch(() => undefined);
    }
  }

  play(name: SfxName): void {
    if (!this.enabled) return;
    const context = this.ensureContext();
    if (!context || !this.master) return;
    if (context.state === 'suspended') {
      void context.resume().catch(() => undefined);
    }
    const recipe = SFX_RECIPES[name];
    const start = context.currentTime + 0.01;
    for (const tone of recipe.tones ?? []) this.playTone(context, this.master, tone, start);
    for (const noise of recipe.noises ?? []) this.playNoise(context, this.master, noise, start);
  }

  private ensureContext(): AudioContext | null {
    if (this.context) return this.context;
    try {
      const context = this.createContext();
      if (!context) return null;
      const master = context.createGain();
      master.gain.value = this.enabled ? MASTER_VOLUME : 0;
      master.connect(context.destination);
      this.context = context;
      this.master = master;
      return context;
    } catch {
      return null;
    }
  }

  private playTone(
    context: AudioContext,
    destination: AudioNode,
    spec: ToneSpec,
    start: number,
  ): void {
    const when = start + (spec.delay ?? 0);
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = spec.type;
    oscillator.frequency.setValueAtTime(Math.max(1, spec.freq), when);
    if (spec.endFreq !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(1, spec.endFreq),
        when + spec.duration,
      );
    }
    gain.gain.setValueAtTime(SILENCE, when);
    gain.gain.exponentialRampToValueAtTime(Math.max(SILENCE, spec.gain), when + 0.005);
    gain.gain.exponentialRampToValueAtTime(SILENCE, when + spec.duration);
    oscillator.connect(gain);
    gain.connect(destination);
    oscillator.start(when);
    oscillator.stop(when + spec.duration + 0.02);
  }

  private playNoise(
    context: AudioContext,
    destination: AudioNode,
    spec: NoiseSpec,
    start: number,
  ): void {
    const when = start + (spec.delay ?? 0);
    const source = context.createBufferSource();
    source.buffer = this.ensureNoiseBuffer(context);
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(spec.filter ?? 1000, when);
    filter.Q.value = 0.7;
    const gain = context.createGain();
    gain.gain.setValueAtTime(Math.max(SILENCE, spec.gain), when);
    gain.gain.exponentialRampToValueAtTime(SILENCE, when + spec.duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    source.start(when, 0, spec.duration);
    source.stop(when + spec.duration);
  }

  private ensureNoiseBuffer(context: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(context.sampleRate * 0.5);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index++) {
      data[index] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }
}

export const sfx = new Sfx();
