import { DIFFICULTY, SCORE, STORAGE_KEYS } from '../config/gameConfig';
import { readStored, writeStored } from '../core/storage';

export class ScoreManager {
  private points = 0;
  private bestScore = ScoreManager.loadBest();
  private newBest = false;

  get current(): number {
    return Math.floor(this.points);
  }

  get best(): number {
    return this.bestScore;
  }

  /** True when the last finished run beat the previous record. */
  get isNewBest(): boolean {
    return this.newBest;
  }

  reset(): void {
    this.points = 0;
    this.newBest = false;
  }

  /** Adds points for `dt` seconds survived. Returns true when a milestone was passed. */
  advance(dt: number, speed: number): boolean {
    const before = Math.floor(this.points / SCORE.milestone);
    this.points += SCORE.pointsPerSecond * (speed / DIFFICULTY.startSpeed) * dt;
    return Math.floor(this.points / SCORE.milestone) > before;
  }

  /** Call once when a run ends. */
  commit(): void {
    if (this.current <= this.bestScore) return;
    this.bestScore = this.current;
    this.newBest = true;
    writeStored(STORAGE_KEYS.bestScore, String(this.bestScore));
  }

  private static loadBest(): number {
    const stored = Number(readStored(STORAGE_KEYS.bestScore));
    return Number.isFinite(stored) && stored > 0 ? Math.floor(stored) : 0;
  }
}
