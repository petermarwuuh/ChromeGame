import * as Phaser from 'phaser';
import { COLORS } from '../config/theme';
import { bakeLogo } from './logoArt';
import { bakeObstacles } from './obstacleArt';
import { bakePickups } from './pickupArt';
import { bakeRunner } from './runnerArt';
import { bake } from './bake';
import { bakeSkylines } from './skylineArt';

export const TEXTURES = {
  runner: 'runner',
  logo: 'logo',
  sky: 'sky',
  ring: 'ring',
  skylineFar: 'skyline-far',
  skylineNear: 'skyline-near',
  skylineLights: 'skyline-lights',
  cell: 'cell',
  shieldPickup: 'shield-pickup',
  bubble: 'bubble',
  spark: 'spark',
  shard: 'shard',
} as const;

/** Creates every texture in the game. All artwork is original and drawn in code. */
export function bakeTextures(scene: Phaser.Scene): void {
  bakeRunner(scene, TEXTURES.runner);
  bakeObstacles(scene);
  bakeLogo(scene, TEXTURES.logo);
  bakeSkylines(scene, TEXTURES.skylineFar, TEXTURES.skylineNear, TEXTURES.skylineLights);
  bakePickups(scene, TEXTURES.cell, TEXTURES.shieldPickup, TEXTURES.bubble);

  // Plain white: the zone palette colours it, one gradient per half.
  bake(scene, TEXTURES.sky, 4, 4, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 4, 4);
  });

  // A broken orbital ring hanging over the city, in greys so that each zone can tint it.
  bake(scene, TEXTURES.ring, 320, 320, (ctx) => {
    ctx.translate(160, 160);
    ctx.rotate(-0.5);
    ctx.lineCap = 'butt';
    const arc = (radius: number, from: number, to: number, width: number, color: string, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(0, 0, radius, from, to);
      ctx.stroke();
    };
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 24;
    arc(122, 0.5, 5.3, 10, '#ffffff', 0.5);
    arc(122, 5.5, 6.1, 10, '#ffffff', 0.85);
    ctx.shadowBlur = 0;
    arc(138, 1.2, 4.4, 1.5, '#ffffff', 0.4);
    arc(104, 3.4, 7.6, 1.5, '#ffffff', 0.5);
    for (let i = 0; i < 40; i++) {
      const angle = 0.6 + i * 0.115;
      arc(122, angle, angle + 0.012, 10, COLORS.void, 0.7);
    }
  });

  bake(scene, TEXTURES.spark, 16, 16, (ctx) => {
    const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.3, 'rgba(255,255,255,0.7)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 16, 16);
  });

  bake(scene, TEXTURES.shard, 12, 12, (ctx) => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(1, 9);
    ctx.lineTo(7, 1);
    ctx.lineTo(11, 11);
    ctx.fill();
  });
}
