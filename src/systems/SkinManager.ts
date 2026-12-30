import * as Phaser from 'phaser';
import { STORAGE_KEYS } from '../config/gameConfig';
import { SKINS, type Skin } from '../config/skins';
import { readStored, writeStored } from '../core/storage';

/** Remembers the cells collected over all runs and which runner is in use. */
export class SkinManager {
  private readonly events = new Phaser.Events.EventEmitter();
  private cells = SkinManager.loadCells();
  private selected = this.loadSelected();
  /** The runner being looked at in the menu, which may still be locked. */
  private shown = this.selected;

  get totalCells(): number {
    return this.cells;
  }

  get current(): Skin {
    return SKINS[this.shown];
  }

  isUnlocked(skin: Skin): boolean {
    return this.cells >= skin.cells;
  }

  /** Shows the next or previous runner, and selects it if it is unlocked. */
  browse(direction: 1 | -1): void {
    this.shown = (this.shown + direction + SKINS.length) % SKINS.length;
    if (this.isUnlocked(this.current)) {
      this.selected = this.shown;
      writeStored(STORAGE_KEYS.skin, this.current.id);
    }
    this.events.emit('change');
  }

  /** Leaves a locked preview, returning to the runner in use. */
  endPreview(): void {
    if (this.shown === this.selected) return;
    this.shown = this.selected;
    this.events.emit('change');
  }

  /** Saves the cells of a run and returns the runner they unlocked, if any. */
  bank(cells: number): Skin | null {
    if (cells <= 0) return null;
    const before = this.cells;
    this.cells += cells;
    writeStored(STORAGE_KEYS.totalCells, String(this.cells));
    return SKINS.filter((skin) => skin.cells > before && skin.cells <= this.cells).pop() ?? null;
  }

  /** Subscribes to changes of the shown runner and returns the matching unsubscribe function. */
  onChange(listener: () => void): () => void {
    this.events.on('change', listener);
    return () => this.events.off('change', listener);
  }

  private loadSelected(): number {
    const id = readStored(STORAGE_KEYS.skin);
    const index = SKINS.findIndex((skin) => skin.id === id);
    return index >= 0 && this.isUnlocked(SKINS[index]) ? index : 0;
  }

  private static loadCells(): number {
    const stored = Number(readStored(STORAGE_KEYS.totalCells));
    return Number.isFinite(stored) && stored > 0 ? Math.floor(stored) : 0;
  }
}
