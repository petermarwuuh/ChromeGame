import * as Phaser from 'phaser';
import { ZONES, ZONE_FADE_SECONDS, ZONE_SECONDS, type ZonePalette } from '../config/zones';

type MutablePalette = { -readonly [K in keyof ZonePalette]: ZonePalette[K] };

const KEYS = Object.keys(ZONES[0].palette) as (keyof ZonePalette)[];

function mix(from: number, to: number, t: number): number {
  const channel = (shift: number): number => {
    const a = (from >> shift) & 0xff;
    return Math.round(a + (((to >> shift) & 0xff) - a) * t) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}

/** Tracks which part of the city the run has reached and fades between palettes. */
export class ZoneManager {
  /** The colours to draw right now. */
  readonly palette: MutablePalette = { ...ZONES[0].palette };
  private from: ZonePalette = ZONES[0].palette;
  private index = 0;
  private fade = 1;

  get name(): string {
    return ZONES[this.index % ZONES.length].name;
  }

  get number(): number {
    return this.index + 1;
  }

  reset(): void {
    if (this.index !== 0) this.enter(0);
  }

  /** Returns true when the run has just crossed into a new zone. */
  reach(elapsed: number): boolean {
    const next = Math.floor(elapsed / ZONE_SECONDS);
    if (next === this.index) return false;
    this.enter(next);
    return true;
  }

  /** Advances the fade. Returns true while the palette is changing. */
  update(dt: number): boolean {
    if (this.fade >= 1) return false;
    this.fade = Phaser.Math.Clamp(this.fade + dt / ZONE_FADE_SECONDS, 0, 1);
    const target = ZONES[this.index % ZONES.length].palette;
    for (const key of KEYS) this.palette[key] = mix(this.from[key], target[key], this.fade);
    return true;
  }

  private enter(index: number): void {
    this.from = { ...this.palette };
    this.index = index;
    this.fade = 0;
  }
}
