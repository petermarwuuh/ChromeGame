import * as Phaser from 'phaser';
import { TOUCH_SLIDE_ZONE } from '../config/gameConfig';
import { viewport } from '../core/services';

export type HoldAction = 'jump' | 'slide';

export interface InputHandlers {
  /** A jump or slide key, or a press on the playfield, went down. */
  onPress(action: HoldAction, source: 'key' | 'pointer'): void;
  onRelease(action: HoldAction): void;
  /** Enter. */
  onConfirm(): void;
  /** Escape. */
  onPauseToggle(): void;
  /** M. */
  onMuteToggle(): void;
}

function holdActionFor(event: KeyboardEvent): HoldAction | null {
  const key = event.key.toLowerCase();
  if (event.code === 'Space' || event.code === 'ArrowUp' || key === 'w') return 'jump';
  if (event.code === 'ArrowDown' || key === 's') return 'slide';
  return null;
}

/**
 * Turns raw keyboard and pointer events into game actions. Key auto-repeat is
 * discarded, so holding a key triggers its action exactly once.
 *
 * On touch screens the left part of the playfield slides and the rest jumps;
 * a mouse click always jumps.
 *
 * The keyboard is read from the window rather than from a scene because Phaser
 * mutes a scene's keyboard while it is paused, and Escape has to resume it.
 */
export class InputController {
  /** What each finger that is down is doing, by pointer id. */
  private readonly held = new Map<number, HoldAction>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly handlers: InputHandlers,
  ) {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown);
    scene.input.on(Phaser.Input.Events.POINTER_UP, this.handlePointerUp);
    scene.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.handlePointerUp);
  }

  destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown);
    this.scene.input.off(Phaser.Input.Events.POINTER_UP, this.handlePointerUp);
    this.scene.input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.handlePointerUp);
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const action = this.actionFor(event);
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) action();
  };

  private actionFor(event: KeyboardEvent): (() => void) | null {
    const hold = holdActionFor(event);
    if (hold) return () => this.handlers.onPress(hold, 'key');
    if (event.code === 'Enter') return () => this.handlers.onConfirm();
    if (event.code === 'Escape') return () => this.handlers.onPauseToggle();
    if (event.key.toLowerCase() === 'm') return () => this.handlers.onMuteToggle();
    return null;
  }

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    const hold = holdActionFor(event);
    if (hold) this.handlers.onRelease(hold);
  };

  private readonly handlePointerDown = (
    pointer: Phaser.Input.Pointer,
    targets: Phaser.GameObjects.GameObject[],
  ): void => {
    // Presses that land on a button belong to that button.
    if (targets.length > 0 || pointer.rightButtonDown()) return;
    const slides = pointer.wasTouch && pointer.x < viewport.canvasWidth * TOUCH_SLIDE_ZONE;
    const action = slides ? 'slide' : 'jump';
    this.held.set(pointer.id, action);
    this.handlers.onPress(action, 'pointer');
  };

  private readonly handlePointerUp = (pointer: Phaser.Input.Pointer): void => {
    const action = this.held.get(pointer.id);
    if (!action) return;
    this.held.delete(pointer.id);
    this.handlers.onRelease(action);
  };
}
