import * as Phaser from 'phaser';
import {
  CRUISE_SPEED,
  MAX_FRAME_SECONDS,
  MAX_STEP_SECONDS,
  PLAYER,
  RESTART_LOCK_MS,
  SCORE,
} from '../config/gameConfig';
import { COLORS, hex } from '../config/theme';
import { GameState } from '../core/gameState';
import { vibrate } from '../core/haptics';
import { audio, gameState, scores, skins, viewport } from '../core/services';
import type { Obstacle } from '../entities/Obstacle';
import type { PickupKind } from '../entities/Pickup';
import { Player } from '../entities/Player';
import { ComboManager } from '../systems/ComboManager';
import { DifficultyManager } from '../systems/DifficultyManager';
import { InputController, type HoldAction } from '../systems/InputController';
import { ObstacleManager } from '../systems/ObstacleManager';
import { PickupManager } from '../systems/PickupManager';
import { ZoneManager } from '../systems/ZoneManager';
import { Hud } from '../ui/Hud';
import { Popups } from '../ui/Popups';
import { Backdrop } from '../world/Backdrop';
import { Effects } from '../world/Effects';
import { Ground } from '../world/Ground';
import { bindLayout } from './bindLayout';
import { SCENES } from './sceneKeys';

/** What the game-over screen shows about the last run. */
export interface RunSummary {
  readonly cells: number;
  readonly bestChain: number;
  readonly zone: number;
  /** Name of the runner this run unlocked. */
  readonly unlocked: string | null;
}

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
  private readonly combo = new ComboManager();
  private readonly zones = new ZoneManager();
  private backdrop!: Backdrop;
  private ground!: Ground;
  private effects!: Effects;
  private player!: Player;
  private obstacles!: ObstacleManager;
  private pickups!: PickupManager;
  private popups!: Popups;
  private hud!: Hud;
  private shielded = false;
  private cells = 0;
  private recordAnnounced = false;
  private hasSlid = false;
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
    this.pickups = new PickupManager(this, this.track);
    this.obstacles = new ObstacleManager(this, this.track, (obstacle, gap) => {
      const { speed, elapsed } = this.difficulty;
      this.pickups.decorate(obstacle, gap, speed, elapsed, this.shielded);
      if (obstacle.isOverhead && !this.hasSlid) {
        const how = this.sys.game.device.input.touch ? 'HOLD LEFT SIDE' : 'DOWN KEY';
        this.hud.announce(`SLIDE: ${how}`, COLORS.magenta);
      }
    });
    this.player = new Player(this, skins.current);
    this.effects = new Effects(this, this.track);
    this.track.add(this.player);
    this.popups = new Popups(this, this.track);
    this.backdrop.recolor(this.zones.palette);
    this.ground.usePalette(this.zones.palette);
    this.hud = new Hud(this);

    bindLayout(this, () => {
      this.track.setY(viewport.groundY);
      this.backdrop.layout(viewport);
      this.backdrop.recolor(this.zones.palette);
      this.ground.layout(viewport);
      this.effects.layout(viewport);
      this.hud.layout(viewport);
    });

    const input = new InputController(this, {
      onPress: (action, source) => {
        if (gameState.is(GameState.Playing)) this.press(action);
        else if (source === 'key' && action === 'jump') this.startOrResume();
      },
      onRelease: (action) => (action === 'jump' ? this.player.releaseJump() : this.player.releaseSlide()),
      onConfirm: () => this.startOrResume(),
      onPauseToggle: () => {
        if (!gameState.transition(GameState.Paused) && gameState.is(GameState.Paused)) this.startOrResume();
      },
      onMuteToggle: () => audio.toggleMuted(),
    });
    const unsubscribe = gameState.onChange((next, previous) => this.handleState(next, previous));
    const unsubscribeSkin = skins.onChange(() => this.applySkin());
    this.applySkin();
    const autoPause = (): void => void gameState.transition(GameState.Paused);
    this.game.events.on(Phaser.Core.Events.BLUR, autoPause);
    this.game.events.on(Phaser.Core.Events.HIDDEN, autoPause);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      input.destroy();
      unsubscribe();
      unsubscribeSkin();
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
    this.pickups.animate(time / 1000);
    this.effects.follow(this.player, this.shielded, this.scrollSpeed, frame, time / 1000);
    if (this.zones.update(frame)) this.backdrop.recolor(this.zones.palette);
    this.backdrop.scroll(this.scrollSpeed * frame);
    this.ground.scroll(this.scrollSpeed * frame);
  }

  private updateRun(frame: number): void {
    const steps = Math.ceil(frame / MAX_STEP_SECONDS);
    const dt = frame / steps;
    for (let i = 0; i < steps && gameState.is(GameState.Playing); i++) this.stepRun(dt);

    this.hud.setScore(scores.current);
    this.hud.setCombo(this.combo);
    this.scrollSpeed = this.difficulty.speed;
  }

  private stepRun(dt: number): void {
    this.difficulty.advance(dt);
    const { speed } = this.difficulty;

    const event = this.player.step(dt, speed);
    if (event === 'jump') {
      audio.playJump();
      this.effects.takeOff();
    } else if (event === 'land') {
      this.effects.land();
    } else if (event === 'slide') {
      this.hasSlid = true;
      audio.playSlide();
    }

    this.obstacles.step(dt, this.difficulty, viewport.width);
    this.pickups.step(speed * dt);
    this.combo.advance(dt);
    scores.advance(dt, speed);
    this.pickups.collect(this.player.y, this.handlePickup);
    if (this.obstacles.checkNearMiss()) this.rewardNearMiss();
    this.checkProgress();

    const hit = this.obstacles.findHit(this.player.y, this.player.bodyHeight);
    if (!hit) return;
    if (this.shielded) this.breakShield(hit);
    else gameState.transition(GameState.GameOver);
  }

  private readonly handlePickup = (kind: PickupKind, x: number, y: number): void => {
    this.effects.collect(x, y);
    if (kind === 'cell') {
      this.cells++;
      this.combo.add();
      scores.addBonus(SCORE.cell * this.combo.multiplier);
      audio.playCell(this.combo.chain);
      return;
    }
    audio.playShieldUp();
    if (this.shielded) {
      scores.addBonus(SCORE.spareShield);
      this.popups.show(x, y - 30, `+${SCORE.spareShield}`, COLORS.cyan);
    } else {
      this.shielded = true;
      this.popups.show(x, y - 30, 'SHIELD', COLORS.cyan);
    }
  };

  private rewardNearMiss(): void {
    this.combo.add();
    const points = SCORE.nearMiss * this.combo.multiplier;
    scores.addBonus(points);
    audio.playNearMiss();
    this.popups.show(PLAYER.x + 24, this.player.y - 100, `CLOSE! +${points}`, COLORS.text);
  }

  /** Announces a new zone or a new record; the record wins if both happen at once. */
  private checkProgress(): void {
    if (this.zones.reach(this.difficulty.elapsed)) {
      audio.playFanfare();
      this.hud.announce(this.zones.name, COLORS.text);
    }
    if (!this.recordAnnounced && scores.best > 0 && scores.current > scores.best) {
      this.recordAnnounced = true;
      audio.playFanfare();
      this.hud.announce('NEW RECORD', COLORS.gold);
    }
    audio.setMusicIntensity(this.difficulty.level);
  }

  /** The shield destroys the obstacle, so there is nothing left to hit straight afterwards. */
  private breakShield(obstacle: Obstacle): void {
    this.shielded = false;
    this.effects.smash(obstacle.x, -40);
    this.obstacles.remove(obstacle);
    audio.playShieldBreak();
    vibrate(50);
    this.shake(160, 7);
  }

  private press(action: HoldAction): void {
    if (action === 'jump') this.player.requestJump();
    else this.player.requestSlide();
  }

  private applySkin(): void {
    this.player.setSkin(skins.current);
    this.effects.setTrailColor(hex(skins.current.colors.far));
  }

  private startOrResume(): void {
    if (gameState.is(GameState.GameOver) && gameState.msInState < RESTART_LOCK_MS) return;
    gameState.transition(GameState.Playing);
  }

  private handleState(next: GameState, previous: GameState): void {
    if (previous === GameState.Paused) this.scene.resume();
    // Cells count towards new runners however the run ends.
    const runEnded = next === GameState.GameOver || (next === GameState.Menu && previous === GameState.Paused);
    const unlocked = runEnded ? skins.bank(this.cells) : null;

    switch (next) {
      case GameState.Playing:
        if (previous !== GameState.Paused) this.beginRun();
        audio.startMusic();
        break;
      case GameState.Paused:
        this.player.releaseControls(); // Releases are not seen while paused.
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
    if (!overlay) return;
    const summary: RunSummary = {
      cells: this.cells,
      bestChain: this.combo.bestChain,
      zone: this.zones.number,
      unlocked: unlocked?.name ?? null,
    };
    this.scene.launch(overlay, summary);
  }

  private resetWorld(): void {
    this.cameras.main.resetFX();
    this.difficulty.reset();
    this.obstacles.reset(viewport.width);
    this.pickups.reset();
    this.combo.reset();
    this.zones.reset();
    this.popups.clear();
    this.effects.clear();
    this.player.reset();
    this.shielded = false;
    this.cells = 0;
    this.recordAnnounced = false;
  }

  private beginRun(): void {
    skins.endPreview();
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
    this.shake(260, 12);
    vibrate(140);
    this.cameras.main.flash(180, 255, 46, 154);
  }

  /** `pixels` must stay below OVERSCAN. */
  private shake(duration: number, pixels: number): void {
    // Phaser scales shake by canvas size and zoom; undo both to get a fixed distance.
    const { canvasWidth, canvasHeight, renderScale } = viewport;
    const intensity = new Phaser.Math.Vector2(
      pixels / (canvasWidth * renderScale),
      pixels / (canvasHeight * renderScale),
    );
    this.cameras.main.shake(duration, intensity);
  }
}
