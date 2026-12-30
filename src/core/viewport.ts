import * as Phaser from 'phaser';
import { VIEW } from '../config/gameConfig';

/**
 * Maps the browser window to a logical coordinate space.
 *
 * At least VIEW.minWidth x VIEW.minHeight is always visible and the longer axis
 * is extended, so there are no letterbox bars and nothing is ever stretched.
 * The canvas is rendered at device resolution, and scenes zoom their camera by
 * `renderScale` so that they can work purely in logical pixels.
 */
export class Viewport {
  width: number = VIEW.minWidth;
  height: number = VIEW.minHeight;
  renderScale = 1;
  /** Enlarges interface elements on small screens to keep them readable. */
  uiScale = 1;

  private readonly events = new Phaser.Events.EventEmitter();
  private cssWidth = 1;

  /** Y of the running surface. Tall screens keep the action near the middle. */
  get groundY(): number {
    return Math.round(Math.min(this.height - 100, Math.max(this.height * 0.66, 400)));
  }

  get canvasWidth(): number {
    return Math.round(this.width * this.renderScale);
  }

  get canvasHeight(): number {
    return Math.round(this.height * this.renderScale);
  }

  /** CSS pixels per canvas pixel. */
  get canvasZoom(): number {
    return this.cssWidth / this.canvasWidth;
  }

  measure(parent: HTMLElement): void {
    const cssWidth = Math.max(1, parent.clientWidth);
    const cssHeight = Math.max(1, parent.clientHeight);
    const cssScale = Math.min(cssWidth / VIEW.minWidth, cssHeight / VIEW.minHeight);

    this.cssWidth = cssWidth;
    this.width = cssWidth / cssScale;
    this.height = cssHeight / cssScale;
    this.renderScale = Math.min(cssScale * (window.devicePixelRatio || 1), VIEW.maxRenderScale);
    this.uiScale = Phaser.Math.Clamp(0.85 / cssScale, 1, this.width / 470);
  }

  /** Keeps the canvas in sync with its parent for the lifetime of the game. */
  attach(game: Phaser.Game, parent: HTMLElement): void {
    const observer = new ResizeObserver(() => {
      this.measure(parent);
      game.scale.setZoom(this.canvasZoom);
      game.scale.resize(this.canvasWidth, this.canvasHeight);
      this.events.emit('change');
    });
    observer.observe(parent);
    game.events.once(Phaser.Core.Events.DESTROY, () => observer.disconnect());
  }

  /** Subscribes to size changes and returns the matching unsubscribe function. */
  onChange(listener: () => void): () => void {
    this.events.on('change', listener);
    return () => this.events.off('change', listener);
  }
}
