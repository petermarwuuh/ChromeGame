import { COLORS } from '../config/theme';
import { GameState } from '../core/gameState';
import { gameState } from '../core/services';
import { Button } from '../ui/Button';
import { SoundButton } from '../ui/IconButtons';
import { createLabel } from '../ui/text';
import { OverlayScene } from './OverlayScene';
import { SCENES } from './sceneKeys';

export class PauseScene extends OverlayScene {
  constructor() {
    super(SCENES.pause, GameState.Paused, 0.72);
  }

  protected build(): void {
    const title = createLabel(this, 0, -120, 'PAUSED', { size: 46, weight: 700, color: COLORS.cyan, spacing: 6 });
    const resume = new Button(this, 0, -30, {
      width: 240,
      height: 58,
      label: 'RESUME',
      primary: true,
      onPress: () => gameState.transition(GameState.Playing),
    });
    const menu = new Button(this, 0, 48, {
      width: 240,
      height: 54,
      label: 'MAIN MENU',
      onPress: () => gameState.transition(GameState.Menu),
    });
    const sound = new SoundButton(this).setPosition(0, 122);
    this.content.add([title, resume, menu, sound]);
  }
}
