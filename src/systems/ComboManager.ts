import { COMBO } from '../config/gameConfig';

/** Collecting cells and near misses build a chain; a long enough pause ends it. */
export class ComboManager {
  private links = 0;
  private longest = 0;
  private timeLeft = 0;

  get chain(): number {
    return this.links;
  }

  get bestChain(): number {
    return this.longest;
  }

  get multiplier(): number {
    return Math.min(COMBO.maxMultiplier, 1 + Math.floor(this.links / COMBO.linksPerLevel));
  }

  /** 1 right after a link, 0 when the chain breaks. */
  get remaining(): number {
    return this.timeLeft / COMBO.timeout;
  }

  reset(): void {
    this.links = 0;
    this.longest = 0;
    this.timeLeft = 0;
  }

  add(): void {
    this.links++;
    this.longest = Math.max(this.longest, this.links);
    this.timeLeft = COMBO.timeout;
  }

  advance(dt: number): void {
    if (this.links === 0) return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft === 0) this.links = 0;
  }
}
