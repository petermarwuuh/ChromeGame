import * as Phaser from 'phaser';

export interface InputHandlers {
  /** Space, Arrow Up or W. */
  onJumpKey(): void;
  /** Press or tap anywhere that is not a button. */
  onTap(): void;
  /** Enter. */
  onConfirm(): void;
  /** Escape. */
  onPauseToggle(): void;
  /** M. */
  onMuteToggle(): void;
}

/**
 * Turns raw keyboard and pointer events into game actions. Key auto-repeat is
 * discarded, so holding a key triggers its action exactly once.
 *
 * The keyboard is read from the window rather than from a scene because Phaser
 * mutes a scene's keyboard while it is paused, and Escape has to resume it.
 */
export class InputController {
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly handlers: InputHandlers,
  ) {
    window.addEventListener('keydown', this.handleKey);
    scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointer);
  }

  destroy(): void {
    window.removeEventListener('keydown', this.handleKey);
    this.scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointer);
  }

  private readonly handleKey = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const action = this.actionFor(event);
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) action();
  };

  private actionFor(event: KeyboardEvent): (() => void) | null {
    switch (event.code) {
      case 'Space':
      case 'ArrowUp':
        return () => this.handlers.onJumpKey();
      case 'Enter':
        return () => this.handlers.onConfirm();
      case 'Escape':
        return () => this.handlers.onPauseToggle();
    }
    switch (event.key.toLowerCase()) {
      case 'w':
        return () => this.handlers.onJumpKey();
      case 'm':
        return () => this.handlers.onMuteToggle();
    }
    return null;
  }

  private readonly handlePointer = (
    pointer: Phaser.Input.Pointer,
    targets: Phaser.GameObjects.GameObject[],
  ): void => {
    // Presses that land on a button belong to that button.
    if (targets.length > 0 || pointer.rightButtonDown()) return;
    this.handlers.onTap();
  };
}
