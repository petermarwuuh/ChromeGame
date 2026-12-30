import * as Phaser from 'phaser';
import { COLORS } from '../config/theme';
import { bake } from './bake';

/** One repeat of a skyline layer, in logical pixels. */
export const SKYLINE = { width: 1024, farHeight: 250, nearHeight: 190 } as const;

interface SkylineStyle {
  readonly seed: string;
  readonly height: number;
  readonly minWidth: number;
  readonly maxWidth: number;
  readonly minRise: number;
  readonly top: string;
  readonly bottom: string;
  readonly edge: string;
  readonly edgeAlpha: number;
  readonly windowAlpha: number;
}

export function bakeSkylines(scene: Phaser.Scene, farKey: string, nearKey: string): void {
  bakeSkyline(scene, farKey, {
    seed: 'nexo-far', height: SKYLINE.farHeight, minWidth: 34, maxWidth: 76, minRise: 0.3,
    top: '#1b1650', bottom: '#2a1a60', edge: COLORS.violet, edgeAlpha: 0.35, windowAlpha: 0.22,
  });
  bakeSkyline(scene, nearKey, {
    seed: 'nexo-near', height: SKYLINE.nearHeight, minWidth: 48, maxWidth: 104, minRise: 0.2,
    top: '#090d26', bottom: '#0d1235', edge: COLORS.cyan, edgeAlpha: 0.45, windowAlpha: 0.5,
  });
}

/** Buildings never cross the texture edge, so the layer repeats without a seam. */
function bakeSkyline(scene: Phaser.Scene, key: string, style: SkylineStyle): void {
  const random = new Phaser.Math.RandomDataGenerator([style.seed]);
  bake(scene, key, SKYLINE.width, style.height, (ctx) => {
    let x = 0;
    while (x < SKYLINE.width) {
      let width = random.between(style.minWidth, style.maxWidth);
      if (SKYLINE.width - x - width < style.minWidth) width = SKYLINE.width - x;
      const rise = Math.round((style.height - 24) * random.realInRange(style.minRise, 1));
      drawBuilding(ctx, style, random, x, width, rise);
      x += width;
    }
  });
}

function drawBuilding(
  ctx: CanvasRenderingContext2D,
  style: SkylineStyle,
  random: Phaser.Math.RandomDataGenerator,
  x: number,
  width: number,
  rise: number,
): void {
  const top = style.height - rise;
  const cut = random.pick([0, 0, 12, 20]);
  const cutLeft = random.frac() < 0.5;

  const roof = (): void => {
    ctx.moveTo(x + 1, top + (cutLeft ? cut : 0));
    if (cutLeft) ctx.lineTo(x + 1 + cut, top);
    ctx.lineTo(x + width - 1 - (cutLeft ? 0 : cut), top);
    if (!cutLeft) ctx.lineTo(x + width - 1, top + cut);
  };

  const gradient = ctx.createLinearGradient(0, top, 0, style.height);
  gradient.addColorStop(0, style.top);
  gradient.addColorStop(1, style.bottom);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  roof();
  ctx.lineTo(x + width - 1, style.height);
  ctx.lineTo(x + 1, style.height);
  ctx.fill();

  ctx.globalAlpha = style.edgeAlpha;
  ctx.strokeStyle = style.edge;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  roof();
  if (random.frac() < 0.35) {
    const mast = x + width / 2;
    ctx.moveTo(mast, top);
    ctx.lineTo(mast, top - random.between(8, 20));
  }
  ctx.stroke();

  for (let wy = top + cut + 12; wy < style.height - 10; wy += 13) {
    for (let wx = x + 9; wx < x + width - 13; wx += 11) {
      if (random.frac() > 0.2) continue;
      ctx.globalAlpha = style.windowAlpha * random.realInRange(0.4, 1);
      ctx.fillStyle = random.pick([COLORS.cyan, COLORS.violet, COLORS.violet, COLORS.magenta]);
      ctx.fillRect(wx, wy, 5, 3);
    }
  }
  ctx.globalAlpha = 1;
}
