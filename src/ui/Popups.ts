import * as Phaser from 'phaser';
import { createLabel } from './text';

const POOL_SIZE = 5;

/** Short floating messages such as "+10". The oldest is reused when all are busy. */
export class Popups {
  private readonly labels: Phaser.GameObjects.Text[] = [];
  private next = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    layer: Phaser.GameObjects.Container,
  ) {
    for (let i = 0; i < POOL_SIZE; i++) {
      const label = createLabel(scene, 0, 0, '', { size: 20, weight: 700 }).setVisible(false);
      this.labels.push(label);
      layer.add(label);
    }
  }

  show(x: number, y: number, message: string, color: string): void {
    const label = this.labels[this.next];
    this.next = (this.next + 1) % POOL_SIZE;
    this.scene.tweens.killTweensOf(label);
    label.setText(message).setColor(color).setPosition(x, y).setAlpha(1).setVisible(true);
    this.scene.tweens.add({
      targets: label,
      y: y - 46,
      alpha: 0,
      duration: 750,
      ease: 'Quad.easeOut',
      onComplete: () => label.setVisible(false),
    });
  }

  clear(): void {
    this.scene.tweens.killTweensOf(this.labels);
    for (const label of this.labels) label.setVisible(false);
  }
}
