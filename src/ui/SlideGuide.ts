import * as Phaser from 'phaser';
import { TOUCH_SLIDE_ZONE } from '../config/gameConfig';
import { COLORS, hex } from '../config/theme';
import type { Viewport } from '../core/viewport';
import { createLabel } from './text';

/** Shows how to get past a hanging curtain: where to hold on a touch screen, or which key. */
export class SlideGuide {
  private readonly root: Phaser.GameObjects.Container;
  private readonly zone: Phaser.GameObjects.Rectangle;
  private readonly tip: Phaser.GameObjects.Container;
  private readonly touch: boolean;
  private shown = false;

  constructor(scene: Phaser.Scene) {
    this.touch = scene.sys.game.device.input.touch;
    this.zone = scene.add
      .rectangle(0, 0, 1, 1, hex(COLORS.cyan), 0.16)
      .setOrigin(0)
      .setStrokeStyle(3, hex(COLORS.cyan), 0.8)
      .setVisible(this.touch);
    const arrow = scene.add.graphics().lineStyle(8, hex(COLORS.cyan));
    for (const y of [40, 62]) arrow.strokePoints([{ x: -24, y }, { x: 0, y: y + 20 }, { x: 24, y }]);
    this.tip = scene.add.container(0, 0, [
      createLabel(scene, 0, -18, this.touch ? 'HOLD HERE' : 'HOLD DOWN KEY', { size: 28, weight: 700, spacing: 2 }),
      createLabel(scene, 0, 14, 'TO SLIDE UNDER', { size: 18, weight: 700, spacing: 2, color: COLORS.cyan }),
      arrow,
    ]);
    this.root = scene.add.container(0, 0, [this.zone, this.tip]).setDepth(90).setVisible(false);
    scene.tweens.add({ targets: arrow, y: 10, duration: 320, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  layout({ width, height, groundY, uiScale }: Viewport): void {
    const zoneWidth = width * TOUCH_SLIDE_ZONE;
    this.zone.setSize(zoneWidth, height);
    // On touch screens the tip sits below the track, under the thumb, when there is room.
    const below = height - groundY > 230 * uiScale;
    const y = this.touch && below ? groundY + 110 * uiScale : groundY * 0.42;
    this.tip.setPosition(this.touch ? zoneWidth / 2 : width / 2, y);
    this.tip.setScale(this.touch ? Math.min(uiScale, zoneWidth / 230) : uiScale);
  }

  setShown(shown: boolean): void {
    if (shown === this.shown) return;
    this.shown = shown;
    this.root.setVisible(shown);
  }
}
