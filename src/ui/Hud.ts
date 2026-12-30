import * as Phaser from 'phaser';
import { COLORS } from '../config/theme';
import { gameState } from '../core/services';
import { GameState } from '../core/gameState';
import type { Viewport } from '../core/viewport';
import { ICON_BUTTON_SIZE, PauseButton } from './IconButtons';
import { createLabel } from './text';

/** Score, best score and the pause button shown during a run. */
export class Hud {
  private readonly root: Phaser.GameObjects.Container;
  private readonly score: Phaser.GameObjects.Text;
  private readonly best: Phaser.GameObjects.Text;
  private readonly pause: PauseButton;
  private shownScore = -1;

  constructor(private readonly scene: Phaser.Scene) {
    const caption = createLabel(scene, 0, 0, 'SCORE', { size: 13, color: COLORS.muted, spacing: 3 });
    this.score = createLabel(scene, 0, 14, '0', { size: 38, weight: 700 });
    this.best = createLabel(scene, 0, 58, '', { size: 14, color: COLORS.muted, spacing: 1 });
    for (const label of [caption, this.score, this.best]) label.setOrigin(0, 0);
    this.pause = new PauseButton(scene, () => gameState.transition(GameState.Paused));
    this.root = scene.add.container(0, 0, [caption, this.score, this.best, this.pause]);
    this.root.setDepth(100).setVisible(false);
  }

  layout({ width, uiScale }: Viewport): void {
    const margin = 20;
    this.root.setScale(uiScale).setPosition(margin, margin);
    this.pause.setPosition((width - margin * 2) / uiScale - ICON_BUTTON_SIZE / 2, ICON_BUTTON_SIZE / 2);
  }

  show(best: number): void {
    this.best.setText(best > 0 ? `BEST ${best}` : '').setVisible(best > 0);
    this.scene.tweens.killTweensOf([this.root, this.score]);
    this.score.setColor(COLORS.text).setScale(1);
    this.root.setVisible(true).setAlpha(0);
    this.scene.tweens.add({ targets: this.root, alpha: 1, duration: 250 });
  }

  hide(): void {
    this.scene.tweens.killTweensOf(this.root);
    this.root.setVisible(false);
  }

  /** Redraws the text only when the whole number changes. */
  setScore(score: number): void {
    if (score === this.shownScore) return;
    this.shownScore = score;
    this.score.setText(String(score));
  }

  celebrate(): void {
    this.score.setColor(COLORS.cyan).setScale(1.18);
    this.scene.tweens.add({
      targets: this.score,
      scale: 1,
      duration: 450,
      ease: 'Cubic.easeOut',
      onComplete: () => this.score.setColor(COLORS.text),
    });
  }
}
