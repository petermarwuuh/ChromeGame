import * as Phaser from 'phaser';

/** Texture pixels per logical pixel. Display baked images at 1 / TEXTURE_SCALE. */
export const TEXTURE_SCALE = 2;

export type Point = readonly [x: number, y: number];

/** Draws a texture once at start-up; `width` and `height` are logical pixels. */
export function bake(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): Phaser.Textures.CanvasTexture {
  const texture = scene.textures.createCanvas(key, width * TEXTURE_SCALE, height * TEXTURE_SCALE);
  if (!texture) throw new Error(`Texture "${key}" could not be created`);
  const ctx = texture.context;
  ctx.scale(TEXTURE_SCALE, TEXTURE_SCALE);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  draw(ctx);
  texture.refresh();
  return texture;
}

export function trace(ctx: CanvasRenderingContext2D, points: readonly Point[], closed = false): void {
  ctx.beginPath();
  points.forEach(([x, y], index) => (index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  if (closed) ctx.closePath();
}

/** Dark shape with a glowing neon outline: the look shared by all artwork. */
export function neonShape(
  ctx: CanvasRenderingContext2D,
  points: readonly Point[],
  color: string,
  fill: string,
  lineWidth = 2,
  glow = 8,
): void {
  ctx.save();
  trace(ctx, points, true);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowColor = color;
  ctx.shadowBlur = glow * TEXTURE_SCALE;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

export function neonLine(
  ctx: CanvasRenderingContext2D,
  points: readonly Point[],
  color: string,
  lineWidth = 2,
  glow = 8,
): void {
  ctx.save();
  trace(ctx, points);
  ctx.shadowColor = color;
  ctx.shadowBlur = glow * TEXTURE_SCALE;
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}
