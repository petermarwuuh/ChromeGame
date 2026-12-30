import * as Phaser from 'phaser';
import { bake } from './bake';

/** One repeat of a skyline layer, in logical pixels. */
export const SKYLINE = { width: 1024, farHeight: 250, nearHeight: 190 } as const;

interface SkylineStyle {
  readonly seed: string;
  readonly height: number;
  readonly minWidth: number;
  readonly maxWidth: number;
  readonly minRise: number;
  /** Wall gradient from roof to street, or null to draw only the lights. */
  readonly body: readonly [string, string] | null;
  /** Strength of roof edges and windows; 0 leaves them out. */
  readonly lightAlpha: number;
}

/** The far layer and the lights are drawn in greys, so that each zone can tint them. */
export function bakeSkylines(scene: Phaser.Scene, farKey: string, nearKey: string, lightsKey: string): void {
  bakeSkyline(scene, farKey, {
    seed: 'nexo-far', height: SKYLINE.farHeight, minWidth: 34, maxWidth: 76, minRise: 0.3,
    body: ['#5c5c5c', '#8a8a8a'], lightAlpha: 0.4,
  });
  const near = { seed: 'nexo-near', height: SKYLINE.nearHeight, minWidth: 48, maxWidth: 104, minRise: 0.2 };
  bakeSkyline(scene, nearKey, { ...near, body: ['#080b1c', '#0c1026'], lightAlpha: 0 });
  bakeSkyline(scene, lightsKey, { ...near, body: null, lightAlpha: 0.6 });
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

  if (style.body) {
    const gradient = ctx.createLinearGradient(0, top, 0, style.height);
    gradient.addColorStop(0, style.body[0]);
    gradient.addColorStop(1, style.body[1]);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    roof();
    ctx.lineTo(x + width - 1, style.height);
    ctx.lineTo(x + 1, style.height);
    ctx.fill();
  }

  // Random values are drawn even for unlit layers, so layers sharing a seed stay aligned.
  ctx.globalAlpha = style.lightAlpha * 0.75;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  roof();
  if (random.frac() < 0.35) {
    const mast = x + width / 2;
    ctx.moveTo(mast, top);
    ctx.lineTo(mast, top - random.between(8, 20));
  }
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  for (let wy = top + cut + 12; wy < style.height - 10; wy += 13) {
    for (let wx = x + 9; wx < x + width - 13; wx += 11) {
      if (random.frac() > 0.2) continue;
      ctx.globalAlpha = style.lightAlpha * random.realInRange(0.25, 1);
      ctx.fillRect(wx, wy, 5, 3);
    }
  }
  ctx.globalAlpha = 1;
}
