import * as Phaser from 'phaser';
import { DIFFICULTY, PLAYER } from '../config/gameConfig';
import { TEXTURE_SCALE } from '../graphics/bake';
import { RUN_FRAMES, RUNNER_FRAME, RUNNER_ORIGIN } from '../graphics/runnerArt';
import { TEXTURES } from '../graphics/textures';

const RUN_ANIMATION = 'runner-run';

// Derived so that designers tune height and air time rather than raw forces.
const GRAVITY = (8 * PLAYER.jumpHeight) / PLAYER.airTime ** 2;
const JUMP_VELOCITY = (4 * PLAYER.jumpHeight) / PLAYER.airTime;

export type PlayerEvent = 'jump' | 'land' | null;

/** The runner. `y` is relative to the ground: 0 is standing, negative is airborne. */
export class Player extends Phaser.GameObjects.Sprite {
  private velocity = 0;
  private grounded = true;
  private crashed = false;
  private jumpBuffer = 0;

  constructor(scene: Phaser.Scene) {
    super(scene, PLAYER.x, 0, TEXTURES.runner, 0);
    this.setOrigin(RUNNER_ORIGIN.x, RUNNER_ORIGIN.y).setScale(1 / TEXTURE_SCALE);
    // Containers do not register their children for updates, and animations need them.
    scene.sys.updateList.add(this);
    if (!scene.anims.exists(RUN_ANIMATION)) {
      scene.anims.create({
        key: RUN_ANIMATION,
        frames: scene.anims.generateFrameNumbers(TEXTURES.runner, { start: 0, end: RUN_FRAMES - 1 }),
        frameRate: 22,
        repeat: -1,
      });
    }
    this.reset();
  }

  get isGrounded(): boolean {
    return this.grounded;
  }

  reset(): void {
    this.y = 0;
    this.velocity = 0;
    this.grounded = true;
    this.crashed = false;
    this.jumpBuffer = 0;
    this.play(RUN_ANIMATION);
  }

  /** Jumps as soon as the runner is on the ground, or never if that takes too long. */
  requestJump(): void {
    this.jumpBuffer = PLAYER.jumpBuffer;
  }

  crash(): void {
    this.crashed = true;
    this.jumpBuffer = 0;
    this.velocity = Math.max(this.velocity, 0);
    this.stop();
    this.setFrame(RUNNER_FRAME.crash);
  }

  /** Quick deformation that springs back; a value above 1 stretches upwards. */
  private squash(stretch: number): void {
    const base = 1 / TEXTURE_SCALE;
    this.scene.tweens.killTweensOf(this);
    this.setScale(base * (2 - stretch), base * stretch);
    this.scene.tweens.add({ targets: this, scaleX: base, scaleY: base, duration: 220, ease: 'Back.easeOut' });
  }

  /** Advances the jump. The integration is exact, so the arc is identical at any frame rate. */
  step(dt: number, speed: number): PlayerEvent {
    let event: PlayerEvent = null;

    if (this.grounded && this.jumpBuffer > 0 && !this.crashed) {
      this.grounded = false;
      this.velocity = -JUMP_VELOCITY;
      this.jumpBuffer = 0;
      this.stop();
      this.squash(1.18);
      event = 'jump';
    }
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (!this.grounded) {
      this.y += this.velocity * dt + 0.5 * GRAVITY * dt * dt;
      this.velocity += GRAVITY * dt;
      if (this.y >= 0) {
        this.y = 0;
        this.velocity = 0;
        this.grounded = true;
        if (!this.crashed) {
          this.play(RUN_ANIMATION);
          this.squash(0.84);
          event = 'land';
        }
      } else if (!this.crashed) {
        this.setFrame(this.velocity < 0 ? RUNNER_FRAME.rise : RUNNER_FRAME.fall);
      }
    }

    this.anims.timeScale = Phaser.Math.Clamp(speed / DIFFICULTY.startSpeed, 0.6, 1.7);
    return event;
  }
}
