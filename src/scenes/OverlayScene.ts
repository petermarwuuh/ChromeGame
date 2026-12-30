import * as Phaser from 'phaser';
import { COLORS, hex } from '../config/theme';
import type { GameState } from '../core/gameState';
import { gameState, viewport } from '../core/services';
import { bindLayout } from './bindLayout';

/**
 * Base for the interface scenes drawn on top of the game world. An overlay
 * belongs to one game state and fades itself out when that state ends.
 */
export abstract class OverlayScene extends Phaser.Scene {
  /** Positioned at the screen centre and scaled for small screens. */
  protected content!: Phaser.GameObjects.Container;
  private shade!: Phaser.GameObjects.Rectangle;

  protected constructor(
    key: string,
    private readonly ownState: GameState,
    private readonly shadeAlpha: number,
    private readonly entranceDelay = 0,
  ) {
    super(key);
  }

  /** Adds the overlay's objects to `content`. */
  protected abstract build(): void;

  /** Positions anything that depends on the screen size. */
  protected layout(): void {
    this.content.setPosition(viewport.width / 2, viewport.height / 2).setScale(viewport.uiScale);
  }

  create(): void {
    this.shade = this.add.rectangle(0, 0, 1, 1, hex(COLORS.void), this.shadeAlpha).setOrigin(0);
    this.content = this.add.container(0, 0);
    this.build();
    bindLayout(this, () => {
      this.shade.setSize(viewport.width, viewport.height);
      this.layout();
    });

    const unsubscribe = gameState.onChange((next) => {
      if (next !== this.ownState) this.leave();
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, unsubscribe);

    this.input.enabled = true;
    this.shade.setAlpha(0);
    this.content.setAlpha(0);
    this.tweens.add({
      targets: [this.shade, this.content],
      alpha: 1,
      delay: this.entranceDelay,
      duration: 260,
      ease: 'Cubic.easeOut',
    });
  }

  private leave(): void {
    this.input.enabled = false;
    this.tweens.killTweensOf([this.shade, this.content]);
    this.tweens.add({
      targets: [this.shade, this.content],
      alpha: 0,
      duration: 160,
      onComplete: () => this.scene.stop(),
    });
  }
}
