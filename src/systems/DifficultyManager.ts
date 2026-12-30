import type { DifficultyProfile } from '../config/gameConfig';

/** Turns time survived into world speed and a 0-1 difficulty level. */
export class DifficultyManager {
  private seconds = 0;

  constructor(readonly profile: DifficultyProfile) {}

  get elapsed(): number {
    return this.seconds;
  }

  /** Approaches 1 smoothly and never exceeds it, which caps the speed too. */
  get level(): number {
    return 1 - Math.exp(-this.seconds / this.profile.rampTime);
  }

  get speed(): number {
    const { startSpeed, maxSpeed } = this.profile;
    return startSpeed + (maxSpeed - startSpeed) * this.level;
  }

  reset(): void {
    this.seconds = 0;
  }

  advance(dt: number): void {
    this.seconds += dt;
  }
}
