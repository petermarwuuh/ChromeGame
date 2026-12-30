import { DIFFICULTY, SCORE } from '../config/gameConfig';
import { readStored, writeStored } from '../core/storage';

export class ScoreManager {
  private points = 0;
  private bestScore: number;
  private newBest = false;

  constructor(private readonly storageKey: string) {
    this.bestScore = ScoreManager.loadBest(storageKey);
  }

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

  /** Adds points for `dt` seconds survived. */
  advance(dt: number, speed: number): void {
    this.points += SCORE.pointsPerSecond * (speed / DIFFICULTY.startSpeed) * dt;
  }

  addBonus(points: number): void {
    this.points += points;
  }

  /** Call once when a run ends. */
  commit(): void {
    if (this.current <= this.bestScore) return;
    this.bestScore = this.current;
    this.newBest = true;
    writeStored(this.storageKey, String(this.bestScore));
  }

  private static loadBest(key: string): number {
    const stored = Number(readStored(key));
    return Number.isFinite(stored) && stored > 0 ? Math.floor(stored) : 0;
  }
}
