import { COLORS } from '../config/theme';
import { GameState } from '../core/gameState';
import { gameState, scores } from '../core/services';
import { Button } from '../ui/Button';
import { createLabel } from '../ui/text';
import { OverlayScene } from './OverlayScene';
import { SCENES } from './sceneKeys';

export class GameOverScene extends OverlayScene {
  constructor() {
    // The short delay lets the crash read before the results cover it.
    super(SCENES.gameOver, GameState.GameOver, 0.72, 320);
  }

  protected build(): void {
    const title = createLabel(this, 0, -168, 'GAME OVER', { size: 50, weight: 700, color: COLORS.magenta, spacing: 5 });
    const caption = createLabel(this, 0, -110, 'SCORE', { size: 15, color: COLORS.muted, spacing: 4 });
    const score = createLabel(this, 0, -66, String(scores.current), { size: 64, weight: 700 });
    const best = scores.isNewBest
      ? createLabel(this, 0, -12, 'NEW BEST SCORE', { size: 18, weight: 700, color: COLORS.cyan, spacing: 3 })
      : createLabel(this, 0, -12, `BEST  ${scores.best}`, { size: 18, color: COLORS.text, spacing: 2 });
    const restart = new Button(this, 0, 56, {
      width: 240,
      height: 60,
      label: 'RESTART',
      primary: true,
      onPress: () => gameState.transition(GameState.Playing),
    });
    const menu = new Button(this, 0, 134, {
      width: 240,
      height: 54,
      label: 'MAIN MENU',
      onPress: () => gameState.transition(GameState.Menu),
    });
    this.content.add([title, caption, score, best, restart, menu]);
  }
}
