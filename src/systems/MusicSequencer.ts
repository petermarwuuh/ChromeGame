const STEP_SECONDS = 60 / 124 / 4; // Sixteenth notes at 124 BPM.
const LOOKAHEAD_SECONDS = 0.2;
const TIMER_MS = 60;
const MUSIC_VOLUME = 0.42;

/** One bar each: A minor, F, C, G. */
const ROOTS = [45, 41, 48, 43];
const ARPEGGIO = [0, 7, 12, 7, 15, 12, 7, 12];
const ARPEGGIO_MAJOR = [0, 7, 12, 7, 16, 12, 7, 12];

const toFrequency = (note: number): number => 440 * 2 ** ((note - 69) / 12);

/** A small generative synthwave loop, scheduled slightly ahead on the audio clock. */
export class MusicSequencer {
  private readonly output: GainNode;
  private timer: number | null = null;
  private step = 0;
  private nextTime = 0;
  private intensity = 0;

  constructor(
    private readonly context: AudioContext,
    destination: AudioNode,
    private readonly noise: AudioBuffer,
  ) {
    this.output = context.createGain();
    this.output.gain.value = 0;
    this.output.connect(destination);
  }

  start(): void {
    if (this.timer !== null) return;
    this.nextTime = this.context.currentTime + 0.05;
    this.output.gain.setTargetAtTime(MUSIC_VOLUME, this.context.currentTime, 0.05);
    this.timer = window.setInterval(() => this.schedule(), TIMER_MS);
  }

  /** 0 is calm, 1 is the full arrangement. */
  setIntensity(level: number): void {
    this.intensity = level;
  }

  stop(): void {
    if (this.timer === null) return;
    window.clearInterval(this.timer);
    this.timer = null;
    this.output.gain.setTargetAtTime(0, this.context.currentTime, 0.04);
  }

  private schedule(): void {
    const now = this.context.currentTime;
    if (this.nextTime < now) this.nextTime = now; // Skip missed notes instead of bursting them.
    while (this.nextTime < now + LOOKAHEAD_SECONDS) {
      this.playStep(this.step, this.nextTime);
      this.step = (this.step + 1) % (ROOTS.length * 16);
      this.nextTime += STEP_SECONDS;
    }
  }

  private playStep(step: number, time: number): void {
    const bar = Math.floor(step / 16);
    const beat = step % 16;
    const root = ROOTS[bar];
    const arpeggio = bar === 0 ? ARPEGGIO : ARPEGGIO_MAJOR;

    if (beat % 4 === 0) this.kick(time);
    if (beat % 4 === 2 || (this.intensity > 0.35 && beat % 2 === 1)) this.hat(time);
    if (this.intensity > 0.6 && beat % 8 === 4) this.snare(time);
    if (beat % 2 === 0) {
      this.note('sawtooth', toFrequency(root - 12), time, 0.17, 0.3, 420 + this.intensity * 900);
      this.note('square', toFrequency(root + 12 + arpeggio[beat / 2]), time, 0.13, 0.07 + this.intensity * 0.04, 2200 + this.intensity * 2500);
    }
  }

  private note(
    type: OscillatorType,
    frequency: number,
    time: number,
    duration: number,
    volume: number,
    cutoff: number,
  ): void {
    const oscillator = this.context.createOscillator();
    const filter = this.context.createBiquadFilter();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    oscillator.connect(filter).connect(this.envelope(time, duration, volume));
    oscillator.start(time);
    oscillator.stop(time + duration + 0.02);
  }

  private kick(time: number): void {
    const oscillator = this.context.createOscillator();
    oscillator.frequency.setValueAtTime(130, time);
    oscillator.frequency.exponentialRampToValueAtTime(42, time + 0.12);
    oscillator.connect(this.envelope(time, 0.18, 0.6));
    oscillator.start(time);
    oscillator.stop(time + 0.2);
  }

  private hat(time: number): void {
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    source.buffer = this.noise;
    filter.type = 'highpass';
    filter.frequency.value = 8000;
    source.connect(filter).connect(this.envelope(time, 0.05, 0.12));
    source.start(time);
    source.stop(time + 0.06);
  }

  private snare(time: number): void {
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    source.buffer = this.noise;
    filter.type = 'bandpass';
    filter.frequency.value = 1900;
    source.connect(filter).connect(this.envelope(time, 0.14, 0.4));
    source.start(time);
    source.stop(time + 0.16);
  }

  private envelope(time: number, duration: number, volume: number): GainNode {
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + duration);
    gain.connect(this.output);
    return gain;
  }
}
