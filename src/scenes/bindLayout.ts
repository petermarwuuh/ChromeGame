import * as Phaser from 'phaser';
import { viewport } from '../core/services';

/**
 * Lets a scene work in logical pixels: zooms its camera to the canvas
 * resolution and re-runs `layout` now and whenever the window changes.
 */
export function bindLayout(scene: Phaser.Scene, layout: () => void): void {
  const apply = (): void => {
    scene.cameras.main
      .setSize(viewport.canvasWidth, viewport.canvasHeight)
      .setOrigin(0, 0)
      .setZoom(viewport.renderScale);
    layout();
  };
  apply();
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, viewport.onChange(apply));
}
