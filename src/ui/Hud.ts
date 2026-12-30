import * as Phaser from 'phaser';
import { COLORS, hex } from '../config/theme';
import { GameState } from '../core/gameState';
import { gameState } from '../core/services';
import type { Viewport } from '../core/viewport';
import type { ComboManager } from '../systems/ComboManager';
import { ICON_BUTTON_SIZE, PauseButton } from './IconButtons';
import { createLabel } from './text';

const COMBO_BAR = { y: 116, width: 74, height: 4 } as const;
const CHARGE_BAR = { y: 130, width: 96, height: 6 } as const;

/** Score, best score, combo, announcements and the pause button shown during a run. */
export class Hud {
  private readonly root: Phaser.GameObjects.Container;
  private readonly score: Phaser.GameObjects.Text;
  private readonly best: Phaser.GameObjects.Text;
  private readonly combo: Phaser.GameObjects.Text;
  private readonly comboBar: Phaser.GameObjects.Rectangle;
  private readonly banner: Phaser.GameObjects.Text;
  private readonly pause: PauseButton;
  private readonly charge: Phaser.GameObjects.Container;
  private readonly chargeBar: Phaser.GameObjects.Rectangle;
  private shownScore = -1;
  private shownMultiplier = 1;

  constructor(private readonly scene: Phaser.Scene) {
    const caption = createLabel(scene, 0, 0, 'SCORE', { size: 13, color: COLORS.muted, spacing: 3 });
    this.score = createLabel(scene, 0, 14, '0', { size: 38, weight: 700 });
    this.best = createLabel(scene, 0, 58, '', { size: 14, color: COLORS.muted, spacing: 1 });
    this.combo = createLabel(scene, 0, 82, '', { size: 26, weight: 700, color: COLORS.gold });
    this.comboBar = scene.add.rectangle(0, COMBO_BAR.y, COMBO_BAR.width, COMBO_BAR.height, hex(COLORS.gold));
    for (const item of [caption, this.score, this.best, this.combo, this.comboBar]) item.setOrigin(0, 0);
    const track = scene.add.rectangle(0, 20, CHARGE_BAR.width, CHARGE_BAR.height, hex(COLORS.cyan), 0.25).setOrigin(0);
    this.chargeBar = scene.add.rectangle(0, 20, CHARGE_BAR.width, CHARGE_BAR.height, hex(COLORS.cyan)).setOrigin(0);
    const chargeCaption = createLabel(scene, 0, 0, 'NEXT SHIELD', { size: 13, color: COLORS.cyan, spacing: 1 });
    this.charge = scene.add.container(0, CHARGE_BAR.y, [chargeCaption.setOrigin(0), track, this.chargeBar]);
    this.charge.setVisible(false);
    this.banner = createLabel(scene, 0, 0, '', { size: 30, weight: 700, spacing: 5 }).setAlpha(0);
    this.pause = new PauseButton(scene, () => gameState.transition(GameState.Paused));
    this.root = scene.add.container(0, 0, [
      caption, this.score, this.best, this.combo, this.comboBar, this.charge, this.banner, this.pause,
    ]);
    this.root.setDepth(100).setVisible(false);
  }

  layout({ width, groundY, uiScale }: Viewport): void {
    const margin = 20;
    this.root.setScale(uiScale).setPosition(margin, margin);
    this.pause.setPosition((width - margin * 2) / uiScale - ICON_BUTTON_SIZE / 2, ICON_BUTTON_SIZE / 2);
    this.banner.setPosition((width / 2 - margin) / uiScale, (groundY * 0.36 - margin) / uiScale);
  }

  show(best: number): void {
    this.best.setText(best > 0 ? `BEST ${best}` : '').setVisible(best > 0);
    this.scene.tweens.killTweensOf([this.root, this.combo, this.banner]);
    this.banner.setAlpha(0);
    this.combo.setVisible(false).setScale(1);
    this.comboBar.setVisible(false);
    this.shownMultiplier = 1;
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

  setCombo({ chain, multiplier, remaining }: ComboManager): void {
    this.comboBar.setVisible(chain > 0).setScale(remaining, 1);
    if (multiplier === this.shownMultiplier) return;
    const raised = multiplier > this.shownMultiplier;
    this.shownMultiplier = multiplier;
    this.combo.setVisible(multiplier > 1).setText(`x${multiplier}`);
    if (!raised) return;
    this.scene.tweens.killTweensOf(this.combo);
    this.combo.setScale(1.6);
    this.scene.tweens.add({ targets: this.combo, scale: 1, duration: 300, ease: 'Back.easeOut' });
  }

  /** How far the collected cells are towards the next shield, from 0 to 1. */
  setShieldCharge(charge: number): void {
    this.charge.setVisible(true);
    this.chargeBar.setScale(charge, 1);
  }

  /** Large message above the track; a newer one replaces it. */
  announce(message: string, color: string): void {
    this.scene.tweens.killTweensOf(this.banner);
    this.banner.setText(message).setColor(color).setAlpha(0).setScale(1.25);
    this.scene.tweens.add({ targets: this.banner, alpha: 1, scale: 1, duration: 220, ease: 'Cubic.easeOut' });
    this.scene.tweens.add({ targets: this.banner, alpha: 0, delay: 1400, duration: 350 });
  }
}
