import * as Phaser from 'phaser';
import { PLAYER } from '../config/gameConfig';
import { COLORS, hex } from '../config/theme';
import type { Player } from '../entities/Player';
import { TEXTURE_SCALE } from '../graphics/bake';
import { RUNNER_ORIGIN } from '../graphics/runnerArt';
import type { Viewport } from '../core/viewport';
import { TEXTURES } from '../graphics/textures';

const GHOST_COUNT = 6;
const GHOST_INTERVAL = 0.045;
const GHOST_LIFE = 0.27;

type Emitter = Phaser.GameObjects.Particles.ParticleEmitter;

/** All particle effects. Emitters recycle their particles internally. */
export class Effects {
  private readonly motes: Emitter;
  private readonly sparks: Emitter;
  private readonly debris: Emitter;
  private readonly glitter: Emitter;
  private readonly streaks: Emitter;
  private readonly bubble: Phaser.GameObjects.Image;
  private readonly ghosts: Phaser.GameObjects.Image[] = [];
  private nextGhost = 0;
  private ghostTimer = 0;
  private trailColor = 0xffffff;

  constructor(scene: Phaser.Scene, layer: Phaser.GameObjects.Container) {
    this.motes = scene.add
      .particles(0, 0, TEXTURES.spark, {
        lifespan: 6000,
        frequency: 380,
        speedX: { min: -46, max: -16 },
        speedY: { min: -16, max: -4 },
        scale: { min: 0.08, max: 0.2 },
        alpha: { onEmit: () => 0, onUpdate: (_p, _k, t) => Math.sin(t * Math.PI) * 0.7 },
        tint: [hex(COLORS.cyan), hex(COLORS.violet)],
        blendMode: 'ADD',
      })
      .setDepth(-25);

    this.sparks = scene.add.particles(0, 0, TEXTURES.spark, {
      emitting: false,
      lifespan: { min: 180, max: 420 },
      speedX: { min: -260, max: -60 },
      speedY: { min: -110, max: -10 },
      gravityY: 300,
      scale: { start: 0.32, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: hex(COLORS.cyan),
      blendMode: 'ADD',
    });

    this.debris = scene.add.particles(0, 0, TEXTURES.shard, {
      emitting: false,
      lifespan: { min: 450, max: 1000 },
      speed: { min: 80, max: 460 },
      angle: { min: 190, max: 350 },
      gravityY: 900,
      rotate: { min: 0, max: 360 },
      scale: { start: 0.55, end: 0 },
      tint: [hex(COLORS.cyan), hex(COLORS.magenta), 0xffffff],
      blendMode: 'ADD',
    });
    this.glitter = scene.add.particles(0, 0, TEXTURES.spark, {
      emitting: false,
      lifespan: { min: 200, max: 450 },
      speed: { min: 40, max: 210 },
      scale: { start: 0.34, end: 0 },
      tint: hex(COLORS.gold),
      blendMode: 'ADD',
    });

    this.streaks = scene.add
      .particles(0, 0, TEXTURES.spark, {
        emitting: false,
        frequency: 22,
        lifespan: 900,
        speedX: { min: -2200, max: -1400 },
        scaleX: { min: 4, max: 9 },
        scaleY: 0.12,
        alpha: { min: 0.25, max: 0.6 },
        blendMode: 'ADD',
      })
      .setDepth(-5);

    for (let i = 0; i < GHOST_COUNT; i++) {
      const ghost = scene.add.image(0, 0, '__DEFAULT');
      ghost.setOrigin(RUNNER_ORIGIN.x, RUNNER_ORIGIN.y).setScale(1 / TEXTURE_SCALE).setAlpha(0);
      this.ghosts.push(ghost.setBlendMode('ADD'));
    }
    this.bubble = scene.add.image(0, 0, TEXTURES.bubble).setScale(1 / TEXTURE_SCALE).setVisible(false);
    layer.add([...this.ghosts, this.sparks, this.debris, this.glitter, this.bubble]);
  }

  layout({ width, groundY }: Viewport): void {
    this.streaks.clearEmitZones();
    this.streaks.addEmitZone({
      type: 'random',
      source: new Phaser.Geom.Rectangle(width + 80, groundY * 0.25, 1, groundY * 0.7),
    } as Phaser.Types.GameObjects.Particles.EmitZoneData);
    this.motes.clearEmitZones();
    this.motes.addEmitZone({
      type: 'random',
      source: new Phaser.Geom.Rectangle(0, groundY * 0.3, width * 1.15, groundY * 0.65),
    } as Phaser.Types.GameObjects.Particles.EmitZoneData);
  }

  setTrailColor(color: number): void {
    this.trailColor = color;
  }

  takeOff(): void {
    this.sparks.emitParticleAt(PLAYER.x - 6, -2, 9);
  }

  land(): void {
    this.sparks.emitParticleAt(PLAYER.x, -2, 6);
  }

  crash(playerY: number): void {
    this.debris.emitParticleAt(PLAYER.x + 10, playerY - 40, 34);
  }

  collect(x: number, y: number): void {
    this.glitter.emitParticleAt(x, y, 7);
  }

  smash(x: number, y: number): void {
    this.debris.emitParticleAt(x, y, 26);
  }

  /** Lines of rushing air during a dash. */
  setRushing(rushing: boolean): void {
    if (this.streaks.emitting !== rushing) this.streaks.emitting = rushing;
  }

  /** Afterimages behind a jump or dash, and the shield bubble around the runner. */
  follow(player: Player, shielded: boolean, speed: number, dt: number, seconds: number): void {
    this.bubble.setVisible(shielded);
    if (shielded) {
      this.bubble.setPosition(PLAYER.x + 2, player.y - 42).setAlpha(0.75 + Math.sin(seconds * 6) * 0.2);
    }

    for (const ghost of this.ghosts) {
      ghost.x -= speed * dt * 0.45;
      ghost.alpha = Math.max(0, ghost.alpha - (dt / GHOST_LIFE) * 0.45);
    }
    this.ghostTimer -= dt;
    if (player.isSliding && this.ghostTimer <= 0) {
      this.ghostTimer = GHOST_INTERVAL;
      this.sparks.emitParticleAt(PLAYER.x + 26, -2, 2);
    }
    if ((player.isGrounded && !this.streaks.emitting) || this.ghostTimer > 0) return;
    this.ghostTimer = GHOST_INTERVAL;
    const ghost = this.ghosts[this.nextGhost];
    this.nextGhost = (this.nextGhost + 1) % GHOST_COUNT;
    ghost.setTexture(player.texture.key, player.frame.name).setTint(this.trailColor);
    ghost.setPosition(player.x, player.y).setAlpha(0.45);
  }

  clear(): void {
    this.bubble.setVisible(false);
    this.setRushing(false);
    for (const ghost of this.ghosts) ghost.setAlpha(0);
  }
}
