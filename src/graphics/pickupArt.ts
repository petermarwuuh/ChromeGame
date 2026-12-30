import * as Phaser from 'phaser';
import { COLORS } from '../config/theme';
import { bake, neonLine, neonShape } from './bake';

export function bakePickups(scene: Phaser.Scene, cellKey: string, shieldKey: string, bubbleKey: string): void {
  // Energy cell: a gold hexagon with a bright bolt.
  bake(scene, cellKey, 44, 44, (ctx) => {
    ctx.translate(22, 22);
    neonShape(ctx, [[0, -11], [9, -5.5], [9, 5.5], [0, 11], [-9, 5.5], [-9, -5.5]], COLORS.gold, '#5a3d06', 2.2, 7);
    neonLine(ctx, [[2, -5.5], [-2.5, 0.5], [2.5, 0], [-2, 5.5]], '#fff6d6', 1.8, 3);
  });

  bake(scene, shieldKey, 64, 64, (ctx) => {
    ctx.translate(32, 32);
    neonShape(ctx, [[0, -17], [15, -11], [14, 5], [0, 18], [-14, 5], [-15, -11]], COLORS.cyan, '#0c3a58', 2.5, 9);
    neonLine(ctx, [[-6, 0], [-1, 6], [7, -5]], '#ffffff', 2.5, 5);
  });

  bake(scene, bubbleKey, 128, 128, (ctx) => {
    const gradient = ctx.createRadialGradient(64, 64, 26, 64, 64, 54);
    gradient.addColorStop(0, 'rgba(34,230,255,0)');
    gradient.addColorStop(1, 'rgba(34,230,255,0.3)');
    ctx.fillStyle = gradient;
    ctx.strokeStyle = COLORS.cyan;
    ctx.lineWidth = 2;
    ctx.shadowColor = COLORS.cyan;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(64, 64, 53, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
}
