import * as Phaser from 'phaser';
import { PLAYER } from '../config/gameConfig';
import { COLORS, hex } from '../config/theme';
import type { Viewport } from '../core/viewport';
import { TEXTURES } from '../graphics/textures';

type Emitter = Phaser.GameObjects.Particles.ParticleEmitter;

/** All particle effects. Emitters recycle their particles internally. */
export class Effects {
  private readonly motes: Emitter;
  private readonly sparks: Emitter;
  private readonly debris: Emitter;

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
    layer.add([this.sparks, this.debris]);
  }

  layout({ width, groundY }: Viewport): void {
    this.motes.clearEmitZones();
    this.motes.addEmitZone({
      type: 'random',
      source: new Phaser.Geom.Rectangle(0, groundY * 0.3, width * 1.15, groundY * 0.65),
    } as Phaser.Types.GameObjects.Particles.EmitZoneData);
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
}
