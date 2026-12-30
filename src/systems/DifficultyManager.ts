import { BOOST, type DifficultyProfile } from '../config/gameConfig';

/** Turns time survived into world speed and a 0-1 difficulty level. */
export class DifficultyManager {
  private seconds = 0;
  private boostLeft = 0;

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
    const speed = startSpeed + (maxSpeed - startSpeed) * this.level;
    if (!this.boosting) return speed;
    return speed * (1 + (BOOST.speedFactor - 1) * Math.min(1, this.boostLeft / BOOST.easeOut));
  }

  get boosting(): boolean {
    return this.boostLeft > 0;
  }

  /** Starts a dash and returns the most ground it can cover, in pixels. */
  startBoost(): number {
    this.boostLeft = BOOST.seconds;
    return this.speed * BOOST.seconds;
  }

  reset(): void {
    this.seconds = 0;
    this.boostLeft = 0;
  }

  advance(dt: number): void {
    this.seconds += dt;
    this.boostLeft = Math.max(0, this.boostLeft - dt);
  }
}
