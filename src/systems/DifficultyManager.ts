import { DIFFICULTY } from '../config/gameConfig';

/** Turns time survived into world speed and a 0-1 difficulty level. */
export class DifficultyManager {
  private seconds = 0;

  get elapsed(): number {
    return this.seconds;
  }

  /** Approaches 1 smoothly and never exceeds it, which caps the speed too. */
  get level(): number {
    return 1 - Math.exp(-this.seconds / DIFFICULTY.rampTime);
  }

  get speed(): number {
    const { startSpeed, maxSpeed } = DIFFICULTY;
    return startSpeed + (maxSpeed - startSpeed) * this.level;
  }

  reset(): void {
    this.seconds = 0;
  }

  advance(dt: number): void {
    this.seconds += dt;
  }
}
