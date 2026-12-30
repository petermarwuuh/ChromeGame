import * as Phaser from 'phaser';
import { STORAGE_KEYS } from '../config/gameConfig';
import { readStored, writeStored } from '../core/storage';
import { MusicSequencer } from './MusicSequencer';

const MASTER_VOLUME = 0.5;

/**
 * Synthesises every sound with Web Audio, so there are no files to load.
 * To use recorded assets instead, replace the body of the matching play method.
 * All methods are safe to call when audio is unavailable or still locked.
 */
export class AudioManager {
  private readonly events = new Phaser.Events.EventEmitter();
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private music: MusicSequencer | null = null;
  private musicWanted = false;
  private isMuted = readStored(STORAGE_KEYS.muted) === '1';

  get muted(): boolean {
    return this.isMuted;
  }

  /** Browsers only allow audio after a user gesture, so wait for one. */
  attachUnlock(): void {
    for (const type of ['pointerup', 'touchend', 'keydown']) {
      window.addEventListener(type, () => this.unlock(), { passive: true });
    }
  }

  toggleMuted(): void {
    this.setMuted(!this.isMuted);
    writeStored(STORAGE_KEYS.muted, this.isMuted ? '1' : '0');
  }

  /** Changes the sound without saving it as the player's own choice. */
  setMuted(muted: boolean): void {
    if (muted === this.isMuted) return;
    this.isMuted = muted;
    if (this.context && this.master) {
      this.master.gain.setTargetAtTime(this.isMuted ? 0 : MASTER_VOLUME, this.context.currentTime, 0.02);
    }
    this.syncMusic();
    this.events.emit('mute');
  }

  /** Subscribes to mute changes and returns the matching unsubscribe function. */
  onMuteChange(listener: () => void): () => void {
    this.events.on('mute', listener);
    return () => this.events.off('mute', listener);
  }

  startMusic(): void {
    this.musicWanted = true;
    this.syncMusic();
  }

  stopMusic(): void {
    this.musicWanted = false;
    this.syncMusic();
  }

  playJump(): void {
    this.tone('square', 260, 620, 0.16, 0.14);
    this.tone('sine', 520, 1240, 0.12, 0.12);
  }

  playSlide(): void {
    this.tone('sawtooth', 420, 110, 0.22, 0.07);
    this.tone('triangle', 240, 90, 0.2, 0.16);
  }

  /** 0 is calm, 1 is the full arrangement. */
  setMusicIntensity(level: number): void {
    this.music?.setIntensity(level);
  }

  /** Climbs a pentatonic scale as the chain grows, so a combo plays a melody. */
  playCell(chain: number): void {
    const step = Math.min(chain, 14);
    const note = 72 + Math.floor(step / 5) * 12 + [0, 2, 4, 7, 9][step % 5];
    const frequency = 440 * 2 ** ((note - 69) / 12);
    this.tone('triangle', frequency, frequency, 0.14, 0.17);
    this.tone('sine', frequency * 2, frequency * 2, 0.08, 0.08, 0.03);
  }

  playNearMiss(): void {
    this.tone('sawtooth', 900, 1800, 0.12, 0.07);
    this.tone('triangle', 1175, 1175, 0.16, 0.16, 0.06);
  }

  playShieldUp(): void {
    this.tone('triangle', 330, 990, 0.3, 0.22);
    this.tone('sine', 660, 1980, 0.35, 0.12, 0.05);
  }

  playShieldBreak(): void {
    this.tone('square', 900, 90, 0.3, 0.2);
    this.tone('triangle', 1600, 300, 0.25, 0.2);
  }

  playFanfare(): void {
    [523, 659, 784, 1047].forEach((frequency, index) => {
      this.tone('triangle', frequency, frequency, 0.24, 0.17, index * 0.07);
    });
  }

  playBoost(): void {
    this.tone('sawtooth', 180, 980, 0.5, 0.1);
    this.tone('triangle', 360, 1500, 0.45, 0.12);
  }

  playClick(): void {
    this.tone('triangle', 660, 990, 0.07, 0.18);
  }

  playCrash(): void {
    this.tone('sawtooth', 320, 38, 0.6, 0.32);
    this.tone('square', 150, 30, 0.45, 0.2, 0.03);

    const { context, master, noise } = this;
    if (!context || !master || !noise || this.isMuted) return;
    const now = context.currentTime;
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = noise;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(5000, now);
    filter.frequency.exponentialRampToValueAtTime(200, now + 0.45);
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    source.connect(filter).connect(gain).connect(master);
    source.start(now);
    source.stop(now + 0.5);
  }

  private unlock(): void {
    try {
      if (!this.context) this.createGraph();
      if (this.context && this.context.state !== 'running') void this.context.resume().catch(() => undefined);
    } catch {
      this.context = null; // No Web Audio: stay silent.
    }
  }

  private createGraph(): void {
    const context = new AudioContext();
    const master = context.createGain();
    master.gain.value = this.isMuted ? 0 : MASTER_VOLUME;
    master.connect(context.destination);

    const noise = context.createBuffer(1, Math.floor(context.sampleRate * 0.5), context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    this.context = context;
    this.master = master;
    this.noise = noise;
    this.music = new MusicSequencer(context, master, noise);
    this.syncMusic();
  }

  private syncMusic(): void {
    if (this.musicWanted && !this.isMuted) this.music?.start();
    else this.music?.stop();
  }

  private tone(
    type: OscillatorType,
    from: number,
    to: number,
    duration: number,
    volume: number,
    delay = 0,
  ): void {
    const { context, master } = this;
    if (!context || !master || this.isMuted) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain).connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }
}
