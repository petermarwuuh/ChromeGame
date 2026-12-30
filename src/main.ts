import * as Phaser from 'phaser';
import '@fontsource/oxanium/latin-500.css';
import '@fontsource/oxanium/latin-700.css';
import './style.css';
import { COLORS, FONT_FAMILY } from './config/theme';
import { audio, gameState, scores, study, viewport } from './core/services';
import { BootScene } from './scenes/BootScene';
import { GameOverScene } from './scenes/GameOverScene';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { PauseScene } from './scenes/PauseScene';
import { QuestionScene } from './scenes/QuestionScene';

const FONT_TIMEOUT_MS = 2500;

/** Canvas text does not wait for web fonts, so load them first; never block the game on them. */
async function loadFonts(): Promise<void> {
  const fonts = Promise.all([500, 700].map((weight) => document.fonts.load(`${weight} 20px ${FONT_FAMILY}`)));
  const timeout = new Promise((resolve) => window.setTimeout(resolve, FONT_TIMEOUT_MS));
  await Promise.race([fonts, timeout]).catch(() => undefined);
}

async function launch(): Promise<void> {
  const parent = document.getElementById('game');
  if (!parent) throw new Error('Missing #game element');

  await loadFonts();
  viewport.measure(parent);
  audio.attachUnlock();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: COLORS.void,
    scale: {
      mode: Phaser.Scale.NONE, // Viewport does the scaling; see core/viewport.ts.
      width: viewport.canvasWidth,
      height: viewport.canvasHeight,
      zoom: viewport.canvasZoom,
    },
    input: { activePointers: 3, keyboard: false },
    audio: { noAudio: true }, // AudioManager synthesises sound itself.
    disableContextMenu: true,
    banner: false,
    scene: [BootScene, GameScene, MenuScene, PauseScene, QuestionScene, GameOverScene],
  });
  viewport.attach(game, parent);

  // Handle for debugging and automated play-testing; stripped from production builds.
  if (import.meta.env.DEV) Object.assign(window, { nexorun: { game, gameState, scores, study, viewport } });
}

void launch();
