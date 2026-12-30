import * as Phaser from 'phaser';
import { COLORS, hex } from '../config/theme';
import { audio } from '../core/services';
import { createLabel } from './text';

export interface ButtonOptions {
  readonly width: number;
  readonly height: number;
  readonly label?: string;
  /** Filled call-to-action instead of an outline. */
  readonly primary?: boolean;
  readonly onPress: () => void;
}

const CUT = 12;

/** Angular button that acts on release, so a press can be cancelled by sliding off. */
export class Button extends Phaser.GameObjects.Container {
  protected readonly face: Phaser.GameObjects.Graphics;
  private readonly options: ButtonOptions;
  private hovered = false;

  constructor(scene: Phaser.Scene, x: number, y: number, options: ButtonOptions) {
    super(scene, x, y);
    this.options = options;
    this.face = scene.add.graphics();
    this.add(this.face);
    if (options.label) {
      const color = options.primary ? COLORS.void : COLORS.text;
      this.add(createLabel(scene, 0, 1, options.label, { size: 20, weight: 700, color, spacing: 3 }));
    }
    this.setSize(options.width, options.height);
    this.setInteractive({ useHandCursor: true });
    this.on('pointerover', () => this.setHovered(true));
    this.on('pointerout', () => this.setHovered(false));
    this.on('pointerdown', () => this.animateTo(0.95));
    this.on('pointerup', () => {
      this.animateTo(1);
      audio.playClick();
      options.onPress();
    });
    this.drawFace();
    scene.add.existing(this);
  }

  protected get accent(): number {
    return this.hovered ? 0xffffff : hex(COLORS.cyan);
  }

  protected drawFace(): void {
    const { width, height, primary } = this.options;
    const outline = chamfered(width, height, CUT);
    const cyan = hex(COLORS.cyan);
    this.face.clear();
    if (primary) {
      this.face.fillStyle(cyan, this.hovered ? 0.3 : 0.16);
      this.face.fillPoints(chamfered(width + 14, height + 14, CUT + 4), true);
      this.face.fillStyle(this.hovered ? 0xa8f6ff : cyan, 1).fillPoints(outline, true);
    } else {
      this.face.fillStyle(hex(COLORS.panel), this.hovered ? 0.95 : 0.75).fillPoints(outline, true);
      this.face.lineStyle(1.5, this.accent, this.hovered ? 1 : 0.7).strokePoints(outline, true, true);
    }
  }

  private setHovered(hovered: boolean): void {
    this.hovered = hovered;
    this.drawFace();
    if (!hovered) this.animateTo(1);
  }

  private animateTo(scale: number): void {
    this.scene.tweens.killTweensOf(this);
    this.scene.tweens.add({ targets: this, scale, duration: 80 });
  }
}

/** Rectangle with the top-left and bottom-right corners cut, centred on the origin. */
function chamfered(width: number, height: number, cut: number): Phaser.Math.Vector2[] {
  const x = width / 2;
  const y = height / 2;
  return [
    new Phaser.Math.Vector2(-x + cut, -y),
    new Phaser.Math.Vector2(x, -y),
    new Phaser.Math.Vector2(x, y - cut),
    new Phaser.Math.Vector2(x - cut, y),
    new Phaser.Math.Vector2(-x, y),
    new Phaser.Math.Vector2(-x, -y + cut),
  ];
}
