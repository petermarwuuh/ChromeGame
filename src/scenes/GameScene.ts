import * as Phaser from 'phaser';
import { CRUISE_SPEED, MAX_FRAME_SECONDS, MAX_STEP_SECONDS, RESTART_LOCK_MS } from '../config/gameConfig';
import { GameState } from '../core/gameState';
import { audio, gameState, scores, viewport } from '../core/services';
import { Player } from '../entities/Player';
import { DifficultyManager } from '../systems/DifficultyManager';
import { InputController } from '../systems/InputController';
import { ObstacleManager } from '../systems/ObstacleManager';
import { Hud } from '../ui/Hud';
import { Backdrop } from '../world/Backdrop';
import { Effects } from '../world/Effects';
import { Ground } from '../world/Ground';
import { bindLayout } from './bindLayout';
import { SCENES } from './sceneKeys';

const SHAKE_PIXELS = 12;

const OVERLAYS: Partial<Record<GameState, string>> = {
  MENU: SCENES.menu,
  PAUSED: SCENES.pause,
  GAME_OVER: SCENES.gameOver,
};

/**
 * Owns the world and runs it according to the game state. It lives as long as
 * the page: the menu, pause and game-over screens are overlays on top of it.
 */
export class GameScene extends Phaser.Scene {
  private readonly difficulty = new DifficultyManager();
  private backdrop!: Backdrop;
  private ground!: Ground;
  private effects!: Effects;
  private player!: Player;
  private obstacles!: ObstacleManager;
  private hud!: Hud;
  /** Origin sits on the running surface, so children use ground-relative Y. */
  private track!: Phaser.GameObjects.Container;
  /** Speed at which the scenery moves; coasts to a stop after a crash. */
  private scrollSpeed = CRUISE_SPEED;

  constructor() {
    super(SCENES.game);
  }

  create(): void {
    this.backdrop = new Backdrop(this);
    this.ground = new Ground(this);
    this.track = this.add.container(0, 0);
    this.obstacles = new ObstacleManager(this, this.track);
    this.player = new Player(this);
    this.effects = new Effects(this, this.track);
    this.track.add(this.player);
    this.hud = new Hud(this);

    bindLayout(this, () => {
      this.track.setY(viewport.groundY);
      this.backdrop.layout(viewport);
      this.ground.layout(viewport);
      this.effects.layout(viewport);
      this.hud.layout(viewport);
    });

    const input = new InputController(this, {
      onTap: () => this.jump(),
      onJumpKey: () => (gameState.is(GameState.Playing) ? this.jump() : this.startOrResume()),
      onConfirm: () => this.startOrResume(),
      onPauseToggle: () => {
        if (!gameState.transition(GameState.Paused) && gameState.is(GameState.Paused)) this.startOrResume();
      },
      onMuteToggle: () => audio.toggleMuted(),
    });
    const unsubscribe = gameState.onChange((next, previous) => this.handleState(next, previous));
    const autoPause = (): void => void gameState.transition(GameState.Paused);
    this.game.events.on(Phaser.Core.Events.BLUR, autoPause);
    this.game.events.on(Phaser.Core.Events.HIDDEN, autoPause);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      input.destroy();
      unsubscribe();
      this.game.events.off(Phaser.Core.Events.BLUR, autoPause);
      this.game.events.off(Phaser.Core.Events.HIDDEN, autoPause);
    });

    this.scene.launch(SCENES.menu);
  }

  override update(time: number, deltaMs: number): void {
    const frame = Math.min(deltaMs / 1000, MAX_FRAME_SECONDS);
    switch (gameState.current) {
      case GameState.Playing:
        this.updateRun(frame);
        break;
      case GameState.Menu:
        this.player.step(frame, CRUISE_SPEED);
        break;
      case GameState.GameOver:
        this.player.step(frame, 0);
        this.scrollSpeed *= Math.exp(-7 * frame);
        break;
      case GameState.Paused:
        return;
    }
    this.obstacles.animate(time / 1000);
    this.backdrop.scroll(this.scrollSpeed * frame);
    this.ground.scroll(this.scrollSpeed * frame);
  }

  private updateRun(frame: number): void {
    const steps = Math.ceil(frame / MAX_STEP_SECONDS);
    const dt = frame / steps;
    for (let i = 0; i < steps; i++) {
      this.difficulty.advance(dt);
      const event = this.player.step(dt, this.difficulty.speed);
      if (event === 'jump') {
        audio.playJump();
        this.effects.takeOff();
      } else if (event === 'land') {
        this.effects.land();
      }

      this.obstacles.step(dt, this.difficulty, viewport.width);
      if (scores.advance(dt, this.difficulty.speed)) {
        audio.playMilestone();
        this.hud.celebrate();
      }
      if (this.obstacles.hitsPlayer(this.player.y)) {
        gameState.transition(GameState.GameOver);
        break;
      }
    }
    this.hud.setScore(scores.current);
    this.scrollSpeed = this.difficulty.speed;
  }

  private jump(): void {
    if (gameState.is(GameState.Playing)) this.player.requestJump();
  }

  private startOrResume(): void {
    if (gameState.is(GameState.GameOver) && gameState.msInState < RESTART_LOCK_MS) return;
    gameState.transition(GameState.Playing);
  }

  private handleState(next: GameState, previous: GameState): void {
    if (previous === GameState.Paused) this.scene.resume();

    switch (next) {
      case GameState.Playing:
        if (previous !== GameState.Paused) this.beginRun();
        audio.startMusic();
        break;
      case GameState.Paused:
        this.scene.pause();
        audio.stopMusic();
        break;
      case GameState.GameOver:
        this.endRun();
        break;
      case GameState.Menu:
        this.resetWorld();
        this.scrollSpeed = CRUISE_SPEED;
        this.hud.hide();
        break;
    }

    const overlay = OVERLAYS[next];
    if (overlay) this.scene.launch(overlay);
  }

  private resetWorld(): void {
    this.cameras.main.resetFX();
    this.difficulty.reset();
    this.obstacles.reset(viewport.width);
    this.player.reset();
  }

  private beginRun(): void {
    this.resetWorld();
    scores.reset();
    this.hud.setScore(0);
    this.hud.show(scores.best);
  }

  private endRun(): void {
    scores.commit();
    audio.stopMusic();
    audio.playCrash();
    this.player.crash();
    this.effects.crash(this.player.y);
    this.hud.hide();
    // Phaser scales shake by canvas size and zoom; undo both to get a fixed, overscan-safe distance.
    const { canvasWidth, canvasHeight, renderScale } = viewport;
    const shake = new Phaser.Math.Vector2(
      SHAKE_PIXELS / (canvasWidth * renderScale),
      SHAKE_PIXELS / (canvasHeight * renderScale),
    );
    this.cameras.main.shake(260, shake);
    this.cameras.main.flash(180, 255, 46, 154);
  }
}
