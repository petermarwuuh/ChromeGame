import * as Phaser from 'phaser';
import {
  BOOST,
  CRUISE_SPEED,
  DIFFICULTY,
  MAX_FRAME_SECONDS,
  MAX_STEP_SECONDS,
  PLAYER,
  RESTART_LOCK_MS,
  SCORE,
  SLIDE_GUIDE,
  STUDY,
  STUDY_DIFFICULTY,
} from '../config/gameConfig';
import { COLORS, hex } from '../config/theme';
import { GameState } from '../core/gameState';
import { vibrate } from '../core/haptics';
import { audio, gameState, scores, skins, study, viewport } from '../core/services';
import { listenToParent, sendToParent, STUDY_MODE, type ParentMessage, type QuestionReason } from '../core/studyBridge';
import type { Obstacle } from '../entities/Obstacle';
import type { PickupKind } from '../entities/Pickup';
import { Player } from '../entities/Player';
import { ComboManager } from '../systems/ComboManager';
import { DifficultyManager } from '../systems/DifficultyManager';
import { InputController, type HoldAction } from '../systems/InputController';
import { ObstacleManager } from '../systems/ObstacleManager';
import { PickupManager } from '../systems/PickupManager';
import type { QuestionResult } from '../systems/StudySession';
import { ZoneManager } from '../systems/ZoneManager';
import { Hud } from '../ui/Hud';
import { Popups } from '../ui/Popups';
import { SlideGuide } from '../ui/SlideGuide';
import { Backdrop } from '../world/Backdrop';
import { Effects } from '../world/Effects';
import { Ground } from '../world/Ground';
import { bindLayout } from './bindLayout';
import type { QuestionSceneData } from './QuestionScene';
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
  QUESTION: SCENES.question,
  GAME_OVER: SCENES.gameOver,
};

/**
 * Owns the world and runs it according to the game state. It lives as long as
 * the page: the menu, pause and game-over screens are overlays on top of it.
 */
export class GameScene extends Phaser.Scene {
  private readonly difficulty = new DifficultyManager(STUDY_MODE ? STUDY_DIFFICULTY : DIFFICULTY);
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
  private slideGuide!: SlideGuide;
  /** The guide is up for the curtain ahead. */
  private guiding = false;
  private curtainsPassed = 0;
  /** Study mode: seconds since a crash that is still waiting for its revive question. */
  private fallTime: number | null = null;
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
      const { speed, elapsed, profile } = this.difficulty;
      this.pickups.decorate(obstacle, gap, speed, elapsed, this.shielded, profile.richGaps);
    });
    this.player = new Player(this, skins.current);
    this.effects = new Effects(this, this.track);
    this.track.add(this.player);
    this.popups = new Popups(this, this.track);
    this.backdrop.recolor(this.zones.palette);
    this.ground.usePalette(this.zones.palette);
    this.hud = new Hud(this);
    this.slideGuide = new SlideGuide(this);

    bindLayout(this, () => {
      this.track.setY(viewport.groundY);
      this.backdrop.layout(viewport);
      this.backdrop.recolor(this.zones.palette);
      this.ground.layout(viewport);
      this.effects.layout(viewport);
      this.hud.layout(viewport);
      this.slideGuide.layout(viewport);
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
    const stopListening = study ? listenToParent((message) => this.handleParent(message)) : null;
    // Ignored during a question, when the player is busy on the host page.
    const autoPause = (): void => void gameState.transition(GameState.Paused);
    this.game.events.on(Phaser.Core.Events.BLUR, autoPause);
    this.game.events.on(Phaser.Core.Events.HIDDEN, autoPause);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      input.destroy();
      unsubscribe();
      unsubscribeSkin();
      stopListening?.();
      this.game.events.off(Phaser.Core.Events.BLUR, autoPause);
      this.game.events.off(Phaser.Core.Events.HIDDEN, autoPause);
    });

    this.scene.launch(SCENES.menu);
    if (study) sendToParent({ type: 'ready' });
  }

  override update(time: number, deltaMs: number): void {
    const frame = Math.min(deltaMs / 1000, MAX_FRAME_SECONDS);
    switch (gameState.current) {
      case GameState.Playing:
        if (this.fallTime === null) this.updateRun(frame);
        else this.updateFall(frame, this.fallTime);
        break;
      case GameState.Question:
        this.updateQuestion(frame, time / 1000);
        return;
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

  private updateRun(realFrame: number): void {
    this.updateGuide();
    const slow = this.guiding && STUDY_MODE && !this.player.isSliding;
    const timeScale = slow ? SLIDE_GUIDE.slowdown : 1;
    const frame = realFrame * timeScale;
    const steps = Math.ceil(frame / MAX_STEP_SECONDS);
    const dt = frame / steps;
    for (let i = 0; i < steps && gameState.is(GameState.Playing); i++) this.stepRun(dt);

    this.pickups.fly(frame, this.player.y, this.handlePickup);
    this.updateHud();
    this.effects.setRushing(this.difficulty.boosting);
    this.scrollSpeed = this.difficulty.speed * timeScale;
  }

  private updateHud(): void {
    this.hud.setScore(scores.current);
    this.hud.setCombo(this.combo);
    const { cellsPerShield } = this.difficulty.profile;
    if (cellsPerShield > 0) this.hud.setShieldCharge((this.cells % cellsPerShield) / cellsPerShield);
  }

  /** Explains the first curtains until the player has got past some of them. */
  private updateGuide(): void {
    if (this.curtainsPassed >= SLIDE_GUIDE.lessons) return;
    const near = this.obstacles.isOverheadWithin(this.difficulty.speed * SLIDE_GUIDE.leadTime);
    if (near === this.guiding) return;
    if (!near) this.curtainsPassed++;
    this.guiding = near;
    this.slideGuide.setShown(near);
  }

  /** Takes the guide away without counting its curtain as passed. */
  private cancelGuide(): void {
    this.guiding = false;
    this.slideGuide.setShown(false);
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
    if (!hit) {
      if (study?.owesZoneQuestion && this.isSafeToAsk(speed)) this.ask('zone');
      return;
    }
    if (this.shielded) this.breakShield(hit);
    else if (study?.canRevive) this.fall();
    else gameState.transition(GameState.GameOver);
  }

  /** Crashes, but keeps the run open until the revive question is answered. */
  private fall(): void {
    this.fallTime = 0;
    this.cancelGuide();
    this.effects.setRushing(false);
    audio.stopMusic();
    this.showCrash();
  }

  /** Lets the runner drop to the ground and the world stop before asking. */
  private updateFall(frame: number, fallTime: number): void {
    this.fallTime = fallTime + frame;
    this.player.step(frame, 0);
    this.scrollSpeed *= Math.exp(-7 * frame);
    if (this.player.isGrounded && this.fallTime >= STUDY.fallSeconds) this.ask('revive');
  }

  private ask(reason: QuestionReason): void {
    study?.ask(reason, this.difficulty.elapsed);
    gameState.transition(GameState.Question);
  }

  /** The world stands still until the answer, then rolls again on an empty track during the countdown. */
  private updateQuestion(frame: number, seconds: number): void {
    if (study?.lastResult) {
      this.player.step(frame, this.difficulty.speed);
      this.scrollSpeed = this.difficulty.speed;
      this.pickups.animate(seconds);
      this.pickups.fly(frame, this.player.y, this.handlePickup);
      this.updateHud();
    } else {
      this.scrollSpeed = 0;
    }
    this.effects.follow(this.player, this.shielded, this.scrollSpeed, frame, seconds);
    if (this.zones.update(frame)) this.backdrop.recolor(this.zones.palette);
    this.backdrop.scroll(this.scrollSpeed * frame);
    this.ground.scroll(this.scrollSpeed * frame);
    if (study?.tick(frame)) gameState.transition(GameState.Playing);
  }

  private handleParent(message: ParentMessage): void {
    switch (message.type) {
      case 'start':
        if (gameState.is(GameState.Menu) || gameState.is(GameState.GameOver)) gameState.transition(GameState.Playing);
        break;
      case 'answered':
        this.applyResult(study?.answer(message.requestId, message.correct ? 'correct' : 'wrong'));
        break;
      case 'noQuestion':
        this.applyResult(study?.answer(message.requestId, 'skipped'));
        break;
      case 'setMuted':
        audio.setMuted(message.muted);
        break;
    }
  }

  private applyResult(result: QuestionResult | null | undefined): void {
    if (!study || !result) return;
    const { reason, outcome } = result;
    if (reason === 'revive' && outcome === 'wrong') {
      gameState.transition(GameState.GameOver);
      return;
    }
    if (reason === 'zone' && outcome === 'correct') this.grantShield(PLAYER.x, -PLAYER.hitbox.height);

    this.fallTime = null;
    this.obstacles.clear();
    // Cells must not hang over obstacles that are gone: a correct answer wins them all.
    if (outcome === 'correct') this.pickups.gather();
    else this.pickups.clear();
    this.player.reset();
    study.startCountdown();
    window.focus(); // The answer was given on the host page, which now has the keyboard.
  }

  private readonly handlePickup = (kind: PickupKind, x: number, y: number): void => {
    this.effects.collect(x, y);
    if (kind === 'cell') {
      this.cells++;
      this.combo.add();
      scores.addBonus(SCORE.cell * this.combo.multiplier);
      audio.playCell(this.combo.chain);
      const { cellsPerShield } = this.difficulty.profile;
      if (cellsPerShield > 0 && this.cells % cellsPerShield === 0) this.grantShield(x, y);
      return;
    }
    this.grantShield(x, y);
  };

  private grantShield(x: number, y: number): void {
    audio.playShieldUp();
    if (this.shielded) {
      scores.addBonus(SCORE.spareShield);
      this.popups.show(x, y - 30, `+${SCORE.spareShield}`, COLORS.cyan);
    } else {
      this.shielded = true;
      this.popups.show(x, y - 30, 'SHIELD', COLORS.cyan);
    }
  }

  /** The reward for a correct answer: a safe dash along a trail of cells. */
  private boost(): void {
    const normalSpeed = this.difficulty.speed;
    const distance = this.difficulty.startBoost();
    this.obstacles.holdBack(distance + normalSpeed * BOOST.clearAfter);
    this.pickups.placeTrail(distance);
    audio.playBoost();
    this.hud.announce('BOOST!', COLORS.cyan);
  }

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
      study?.enterZone(this.difficulty.elapsed);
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
    this.pickups.gather(obstacle);
    this.obstacles.remove(obstacle);
    this.cancelGuide();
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

  private isSafeToAsk(speed: number): boolean {
    if (this.difficulty.boosting) return false;
    return this.player.isGrounded && !this.player.isSliding && this.obstacles.isClearFor(speed * STUDY.safeSeconds);
  }

  private startOrResume(): void {
    if (gameState.is(GameState.Question)) return; // Only an answer ends a question.
    if (gameState.is(GameState.GameOver) && gameState.msInState < RESTART_LOCK_MS) return;
    gameState.transition(GameState.Playing);
  }

  private handleState(next: GameState, previous: GameState): void {
    if (previous === GameState.Paused) this.scene.resume();
    // Cells count towards new runners however the run ends.
    const runEnded = next === GameState.GameOver || (next === GameState.Menu && previous === GameState.Paused);
    const unlocked = runEnded ? skins.bank(this.cells) : null;
    if (runEnded) study?.endRun(scores.current, this.zones.number, this.cells, this.combo.bestChain);

    switch (next) {
      case GameState.Playing:
        if (previous === GameState.Question) {
          window.focus();
          if (study?.lastResult?.outcome === 'correct') this.boost();
        } else if (previous !== GameState.Paused) {
          this.beginRun();
        }
        if (this.fallTime === null) audio.startMusic();
        break;
      case GameState.Paused:
        this.player.releaseControls(); // Releases are not seen while paused.
        this.scene.pause();
        audio.stopMusic();
        break;
      case GameState.Question:
        this.player.freeze();
        this.cancelGuide();
        audio.stopMusic();
        break;
      case GameState.GameOver:
        this.endRun();
        // After a revive question the crash has already been shown.
        if (previous === GameState.Playing) this.showCrash();
        break;
      case GameState.Menu:
        this.resetWorld();
        this.scrollSpeed = CRUISE_SPEED;
        this.hud.hide();
        break;
    }

    const overlay = OVERLAYS[next];
    if (!overlay) return;
    if (next === GameState.Question) {
      const data: QuestionSceneData = { onContinue: () => this.applyResult(study?.skip()) };
      this.scene.launch(overlay, data);
      return;
    }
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
    this.obstacles.reset(viewport.width, this.difficulty);
    this.pickups.reset();
    this.cancelGuide();
    this.combo.reset();
    this.zones.reset();
    this.popups.clear();
    this.effects.clear();
    this.player.reset();
    this.shielded = false;
    this.cells = 0;
    this.recordAnnounced = false;
    this.fallTime = null;
  }

  private beginRun(): void {
    skins.endPreview();
    this.resetWorld();
    this.shielded = this.difficulty.profile.startsShielded;
    scores.reset();
    study?.beginRun();
    this.hud.setScore(0);
    this.hud.show(scores.best);
  }

  private endRun(): void {
    scores.commit();
    this.pickups.stopFlights();
    this.cancelGuide();
    this.effects.setRushing(false);
    audio.stopMusic();
    this.hud.hide();
  }

  private showCrash(): void {
    audio.playCrash();
    this.player.crash();
    this.effects.crash(this.player.y);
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
