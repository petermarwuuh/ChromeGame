import * as Phaser from 'phaser';
import { DIFFICULTY, PLAYER } from '../config/gameConfig';
import type { Skin } from '../config/skins';
import { TEXTURE_SCALE } from '../graphics/bake';
import { bakeRunner, RUN_FRAMES, RUNNER_FRAME, RUNNER_ORIGIN, runnerTexture } from '../graphics/runnerArt';

// Derived so that designers tune heights and air time rather than raw forces.
const GRAVITY = (8 * PLAYER.jumpHeight) / PLAYER.airTime ** 2;
const JUMP_VELOCITY = (4 * PLAYER.jumpHeight) / PLAYER.airTime;
/** Stronger pull while rising with the button released; a quick tap peaks at `hopHeight`. */
const RELEASED_GRAVITY = JUMP_VELOCITY ** 2 / (2 * PLAYER.hopHeight);

export type PlayerEvent = 'jump' | 'land' | 'slide' | null;

/** The runner. `y` is relative to the ground: 0 is standing, negative is airborne. */
export class Player extends Phaser.GameObjects.Sprite {
  private velocity = 0;
  private grounded = true;
  private crashed = false;
  private sliding = false;
  private jumpBuffer = 0;
  private jumpHeld = false;
  private slideHeld = false;
  /** Time left of the shortest slide, so a quick tap is still useful. */
  private slideTimer = 0;
  private runAnimation = '';

  constructor(scene: Phaser.Scene, skin: Skin) {
    super(scene, PLAYER.x, 0, '__DEFAULT');
    // Containers do not register their children for updates, and animations need them.
    scene.sys.updateList.add(this);
    this.setSkin(skin);
    this.reset();
  }

  get isGrounded(): boolean {
    return this.grounded;
  }

  get isSliding(): boolean {
    return this.sliding;
  }

  get bodyHeight(): number {
    return this.sliding ? PLAYER.slideHeight : PLAYER.hitbox.height;
  }

  /** Switches artwork, drawing it the first time it is needed. */
  setSkin(skin: Skin): void {
    const { anims, textures } = this.scene;
    const key = runnerTexture(skin);
    if (!textures.exists(key)) bakeRunner(this.scene, skin);
    this.runAnimation = `${key}-run`;
    if (!anims.exists(this.runAnimation)) {
      anims.create({
        key: this.runAnimation,
        frames: anims.generateFrameNumbers(key, { start: 0, end: RUN_FRAMES - 1 }),
        frameRate: 22,
        repeat: -1,
      });
    }
    this.setTexture(key, 0);
    this.setOrigin(RUNNER_ORIGIN.x, RUNNER_ORIGIN.y).setScale(1 / TEXTURE_SCALE);
    this.play(this.runAnimation);
  }

  reset(): void {
    this.y = 0;
    this.velocity = 0;
    this.grounded = true;
    this.crashed = false;
    this.sliding = false;
    this.jumpBuffer = 0;
    this.slideTimer = 0;
    this.releaseControls();
    this.play(this.runAnimation);
  }

  /** Jumps as soon as the runner is on the ground, or never if that takes too long. */
  requestJump(): void {
    this.jumpBuffer = PLAYER.jumpBuffer;
    this.jumpHeld = true;
  }

  releaseJump(): void {
    this.jumpHeld = false;
  }

  /** Slides for as long as it is held. In the air it drops the runner first. */
  requestSlide(): void {
    this.slideHeld = true;
    this.slideTimer = PLAYER.minSlideTime;
  }

  releaseSlide(): void {
    this.slideHeld = false;
  }

  releaseControls(): void {
    this.jumpHeld = false;
    this.slideHeld = false;
  }

  /** Holds the current picture until the next `reset`. */
  freeze(): void {
    this.releaseControls();
    this.stop();
  }

  crash(): void {
    this.crashed = true;
    this.sliding = false;
    this.jumpBuffer = 0;
    this.velocity = Math.max(this.velocity, 0);
    this.stop();
    this.setFrame(RUNNER_FRAME.crash);
  }

  /** Advances the runner by `dt` seconds and reports what it started doing, if anything. */
  step(dt: number, speed: number): PlayerEvent {
    this.anims.timeScale = Phaser.Math.Clamp(speed / DIFFICULTY.startSpeed, 0.6, 1.7);
    if (this.crashed) {
      if (!this.grounded) this.fall(dt);
      return null;
    }

    let event: PlayerEvent = null;
    if (this.grounded && this.jumpBuffer > 0) {
      this.takeOff();
      event = 'jump';
    }
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (!this.grounded) {
      this.fall(dt);
      if (this.grounded) {
        this.play(this.runAnimation);
        this.squash(0.84);
        event = 'land';
      } else {
        this.setFrame(this.velocity < 0 ? RUNNER_FRAME.rise : RUNNER_FRAME.fall);
      }
    }
    return this.updateSlide(dt) ? 'slide' : event;
  }

  private takeOff(): void {
    this.grounded = false;
    this.sliding = false;
    this.slideHeld = false; // Otherwise a finger still sliding would cut the jump short.
    this.slideTimer = 0;
    this.velocity = -JUMP_VELOCITY;
    this.jumpBuffer = 0;
    this.stop();
    this.squash(1.18);
  }

  /** Integrates exactly, splitting the step at the top of the arc, where gravity changes. */
  private fall(dt: number): void {
    const wantsDown = this.slideHeld || this.slideTimer > 0;
    let left = dt;
    if (this.velocity < 0) {
      const base = this.jumpHeld ? GRAVITY : RELEASED_GRAVITY;
      const gravity = wantsDown ? base * PLAYER.dropFactor : base;
      const rising = Math.min(left, -this.velocity / gravity);
      this.integrate(rising, gravity);
      left -= rising;
    }
    if (left > 0) this.integrate(left, wantsDown ? GRAVITY * PLAYER.dropFactor : GRAVITY);
    if (this.y < 0) return;
    this.y = 0;
    this.velocity = 0;
    this.grounded = true;
  }

  private integrate(dt: number, gravity: number): void {
    this.y += this.velocity * dt + 0.5 * gravity * dt * dt;
    this.velocity += gravity * dt;
  }

  /** Returns true on the step a slide begins. The shortest slide is timed from the ground. */
  private updateSlide(dt: number): boolean {
    if (!this.grounded) return false;
    const wanted = this.slideHeld || this.slideTimer > 0;
    this.slideTimer = Math.max(0, this.slideTimer - dt);
    if (wanted === this.sliding) return false;

    this.sliding = wanted;
    if (wanted) {
      this.stop();
      this.setFrame(RUNNER_FRAME.slide);
    } else {
      this.play(this.runAnimation);
    }
    return wanted;
  }

  /** Quick deformation that springs back; a value above 1 stretches upwards. */
  private squash(stretch: number): void {
    const base = 1 / TEXTURE_SCALE;
    this.scene.tweens.killTweensOf(this);
    this.setScale(base * (2 - stretch), base * stretch);
    this.scene.tweens.add({ targets: this, scaleX: base, scaleY: base, duration: 220, ease: 'Back.easeOut' });
  }
}
