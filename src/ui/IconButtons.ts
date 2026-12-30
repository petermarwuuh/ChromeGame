import * as Phaser from 'phaser';
import { audio } from '../core/services';
import { Button } from './Button';

export const ICON_BUTTON_SIZE = 48;

export class PauseButton extends Button {
  constructor(scene: Phaser.Scene, onPress: () => void) {
    super(scene, 0, 0, { width: ICON_BUTTON_SIZE, height: ICON_BUTTON_SIZE, onPress });
  }

  protected override drawFace(): void {
    super.drawFace();
    this.face.fillStyle(this.accent, 1).fillRect(-7, -8, 5, 16).fillRect(2, -8, 5, 16);
  }
}

/** Speaker icon that follows the shared mute setting, wherever it is changed. */
export class SoundButton extends Button {
  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0, {
      width: ICON_BUTTON_SIZE,
      height: ICON_BUTTON_SIZE,
      onPress: () => audio.toggleMuted(),
    });
    this.once(Phaser.GameObjects.Events.DESTROY, audio.onMuteChange(() => this.drawFace()));
  }

  protected override drawFace(): void {
    super.drawFace();
    const g = this.face;
    const color = this.accent;
    g.fillStyle(color, 1);
    g.fillRect(-12, -4, 5, 8);
    g.fillTriangle(-9, 0, 0, -9, 0, 9);
    g.lineStyle(2, color, 1);
    if (audio.muted) {
      g.lineBetween(5, -5, 13, 5).lineBetween(13, -5, 5, 5);
    } else {
      g.beginPath().arc(1, 0, 6, -0.8, 0.8).strokePath();
      g.beginPath().arc(1, 0, 11, -0.8, 0.8).strokePath();
    }
  }
}
