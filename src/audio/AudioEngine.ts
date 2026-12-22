import { save } from '../services/storage';
import { SONG_STEPS, stepAt } from './songs';

export type SoundName =
  | 'move' | 'rotate' | 'hold' | 'lock' | 'hardDrop' | 'clear' | 'tetris' | 'levelUp' | 'gameOver' | 'click';

interface Note {
  /** Número MIDI. */
  note: number;
  /** Segundos após o início do efeito. */
  at: number;
  length: number;
  /** Nota final, quando o som desliza. */
  slideTo?: number;
}

interface Sound {
  wave: OscillatorType;
  volume: number;
  notes: readonly Note[];
  /** Chiado curto junto com o som, para impactos. */
  noise?: number;
}

const run = (notes: readonly number[], gap: number, length: number): Note[] =>
  notes.map((note, i) => ({ note, at: i * gap, length }));

const SOUNDS: Record<SoundName, Sound> = {
  move: { wave: 'square', volume: 0.05, notes: [{ note: 72, at: 0, length: 0.03 }] },
  rotate: { wave: 'square', volume: 0.06, notes: [{ note: 76, at: 0, length: 0.05, slideTo: 83 }] },
  hold: { wave: 'triangle', volume: 0.18, notes: run([64, 71], 0.05, 0.07) },
  lock: { wave: 'triangle', volume: 0.22, notes: [{ note: 45, at: 0, length: 0.07, slideTo: 38 }] },
  hardDrop: {
    wave: 'triangle',
    volume: 0.35,
    notes: [{ note: 50, at: 0, length: 0.12, slideTo: 28 }],
    noise: 0.12,
  },
  clear: { wave: 'square', volume: 0.09, notes: run([72, 76, 79, 84], 0.05, 0.09) },
  tetris: { wave: 'square', volume: 0.11, notes: run([72, 76, 79, 84, 79, 84, 88, 91], 0.055, 0.12) },
  levelUp: { wave: 'square', volume: 0.1, notes: run([67, 72, 76, 79, 84], 0.08, 0.14) },
  gameOver: { wave: 'triangle', volume: 0.28, notes: run([69, 65, 62, 57, 52, 45], 0.15, 0.26) },
  click: { wave: 'square', volume: 0.06, notes: run([79, 84], 0.03, 0.04) },
};

const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
/** Quanto a música é agendada à frente, em segundos. */
const LOOKAHEAD = 0.2;
const MUSIC_VOLUME = 0.5;

/**
 * Sintetizador de efeitos e música com Web Audio, sem arquivos de som.
 * O navegador só libera áudio após um gesto do jogador; ver `unlock`.
 */
class AudioEngine {
  private context: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private timer = 0;
  private step = 0;
  private nextStepAt = 0;
  private level = 1;

  /** Liga o áudio no primeiro gesto e o religa se o sistema o suspender. */
  attach(): void {
    const unlock = () => this.unlock();
    for (const event of ['pointerup', 'touchend', 'keydown']) window.addEventListener(event, unlock);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.context?.suspend();
      else void this.context?.resume();
    });
  }

  private unlock(): void {
    if (!this.context) {
      if (!('AudioContext' in window)) return;
      this.context = new AudioContext();
      this.musicBus = this.context.createGain();
      this.musicBus.gain.value = MUSIC_VOLUME;
      this.musicBus.connect(this.context.destination);
      this.noiseBuffer = createNoise(this.context);
    }
    if (this.context.state !== 'running') void this.context.resume();
  }

  play(name: SoundName): void {
    const { context } = this;
    if (!context || !save.get().sound) return;
    const sound = SOUNDS[name];
    const now = context.currentTime;
    for (const { note, at, length, slideTo } of sound.notes) {
      this.tone(context.destination, sound.wave, note, now + at, length, sound.volume, slideTo);
    }
    if (sound.noise) this.noise(context.destination, now, 0.09, sound.noise, 900);
  }

  startMusic(level: number): void {
    this.stopMusic();
    this.level = level;
    this.step = 0;
    this.resumeMusic();
  }

  /** O andamento acompanha o nível. */
  setLevel(level: number): void {
    this.level = level;
  }

  stopMusic(): void {
    window.clearInterval(this.timer);
    this.timer = 0;
  }

  resumeMusic(): void {
    if (this.timer) return;
    this.nextStepAt = 0;
    this.timer = window.setInterval(() => this.schedule(), 60);
  }

  private schedule(): void {
    const { context, musicBus } = this;
    if (!context || !musicBus || context.state !== 'running' || !save.get().music) {
      this.nextStepAt = 0;
      return;
    }
    // Recomeça do presente se a música esteve parada.
    if (this.nextStepAt < context.currentTime) this.nextStepAt = context.currentTime + 0.05;
    const length = 60 / (112 + Math.min(this.level, 15) * 4) / 2;

    while (this.nextStepAt < context.currentTime + LOOKAHEAD) {
      const { lead, bass, arpeggio, hat } = stepAt(this.step);
      const at = this.nextStepAt;
      if (lead) this.tone(musicBus, 'square', lead, at, length * 1.5, 0.06);
      if (bass) this.tone(musicBus, 'triangle', bass, at, length * 1.6, 0.22);
      if (arpeggio) this.tone(musicBus, 'square', arpeggio, at, length * 0.6, 0.022);
      if (hat) this.noise(musicBus, at, 0.03, 0.03, 6000);
      this.nextStepAt += length;
      this.step = (this.step + 1) % SONG_STEPS;
    }
  }

  private tone(
    output: AudioNode,
    wave: OscillatorType,
    note: number,
    at: number,
    length: number,
    volume: number,
    slideTo?: number,
  ): void {
    const context = this.context!;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency(note), at);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(frequency(slideTo), at + length);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(gain).connect(output);
    oscillator.start(at);
    oscillator.stop(at + length);
  }

  private noise(output: AudioNode, at: number, length: number, volume: number, cutoff: number): void {
    const context = this.context!;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = this.noiseBuffer;
    filter.type = cutoff > 2000 ? 'highpass' : 'lowpass';
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(output);
    source.start(at);
    source.stop(at + length);
  }
}

function createNoise(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, context.sampleRate * 0.2, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

export const audio = new AudioEngine();
