import * as Phaser from 'phaser';
import { PICKUPS, PLAYER } from '../config/gameConfig';
import { TEXTURE_SCALE } from '../graphics/bake';
import { TEXTURES } from '../graphics/textures';

export type PickupKind = 'cell' | 'shield';

/** A reusable collectable. `y` is relative to the ground. */
export class Pickup extends Phaser.GameObjects.Image {
  kind: PickupKind = 'cell';

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0, TEXTURES.cell);
    this.setScale(1 / TEXTURE_SCALE);
  }

  activate(kind: PickupKind, x: number, y: number): void {
    this.kind = kind;
    this.setTexture(kind === 'cell' ? TEXTURES.cell : TEXTURES.shieldPickup);
    this.setPosition(x, y).setScale(1 / TEXTURE_SCALE).setVisible(true).setActive(true);
  }

  deactivate(): void {
    this.setVisible(false).setActive(false);
  }

  /** Cells spin like coins; the shield pulses. */
  animate(seconds: number): void {
    const base = 1 / TEXTURE_SCALE;
    if (this.kind === 'cell') this.scaleX = base * (0.55 + 0.45 * Math.abs(Math.cos(seconds * 4 + this.x * 0.01)));
    else this.setScale(base * (1 + Math.sin(seconds * 6) * 0.08));
  }

  /** The catch area is larger than the artwork: rewards should feel generous. */
  touches(playerY: number): boolean {
    const bodyY = playerY - PLAYER.hitbox.height / 2;
    return Math.abs(this.x - PLAYER.x) < PICKUPS.reach.x && Math.abs(this.y - bodyY) < PICKUPS.reach.y;
  }
}
