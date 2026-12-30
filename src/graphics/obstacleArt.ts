import * as Phaser from 'phaser';
import { OBSTACLES, type ObstacleDefinition, type ObstacleKind } from '../config/obstacles';
import { COLORS } from '../config/theme';
import { bake, neonLine, neonShape } from './bake';

/** Transparent margin around obstacle artwork, leaving room for the glow. */
export const OBSTACLE_PADDING = 20;

const DARK = '#2a0a2e';
const HOT = '#ffd9ec';

export const obstacleTexture = (kind: ObstacleKind): string => `obstacle-${kind}`;

type Painter = (ctx: CanvasRenderingContext2D, width: number, height: number) => void;

/** Painters draw inside a (0, 0, width, height) box whose bottom edge is the underside. */
const PAINTERS: Record<ObstacleKind, Painter> = {
  shards(ctx, w, h) {
    neonShape(ctx, [[w * 0.55, h], [w * 0.8, h * 0.3], [w, h]], COLORS.violet, '#1c1040');
    neonShape(ctx, [[0, h], [w * 0.14, h * 0.42], [w * 0.4, h]], COLORS.violet, '#1c1040');
    neonShape(ctx, [[w * 0.2, h], [w * 0.46, 0], [w * 0.58, h * 0.2], [w * 0.72, h]], COLORS.magenta, DARK);
    neonLine(ctx, [[w * 0.46, 2], [w * 0.42, h * 0.55], [w * 0.5, h - 2]], HOT, 1, 3);
  },

  pylon(ctx, w, h) {
    neonShape(ctx, [[0, h], [4, h - 10], [w - 4, h - 10], [w, h]], COLORS.violet, '#1c1040');
    neonShape(ctx, [[6, h - 10], [6, 20], [w - 6, 20], [w - 6, h - 10]], COLORS.magenta, DARK);
    for (let y = 27; y < h - 13; y += 8) neonLine(ctx, [[9, y + 3], [w - 9, y - 2]], COLORS.magenta, 2, 2);
    neonShape(ctx, [[w / 2, 0], [w / 2 + 9, 9], [w / 2, 18], [w / 2 - 9, 9]], HOT, COLORS.magenta, 1.5, 10);
  },

  fence(ctx, w, h) {
    for (const [y, width] of [[12, 3], [25, 2], [38, 3]]) {
      neonLine(ctx, [[8, y], [w - 8, y]], COLORS.magenta, width + 1.5, 8);
      neonLine(ctx, [[8, y], [w - 8, y]], HOT, width - 1, 0);
    }
    for (const x of [0, w - 11]) {
      neonShape(ctx, [[x, h], [x, 5], [x + 5.5, 0], [x + 11, 5], [x + 11, h]], COLORS.violet, '#1c1040');
    }
  },

  drone(ctx, w, h) {
    const mid = h * 0.5;
    neonLine(ctx, [[8, h - 1], [18, h - 1]], COLORS.violet, 3, 8);
    neonLine(ctx, [[w - 18, h - 1], [w - 8, h - 1]], COLORS.violet, 3, 8);
    neonShape(
      ctx,
      [[0, mid], [12, mid - 9], [20, 2], [w - 20, 2], [w - 12, mid - 9], [w, mid], [w - 12, mid + 10], [12, mid + 10]],
      COLORS.magenta,
      DARK,
    );
    neonLine(ctx, [[5, mid], [15, mid]], COLORS.violet, 1.5, 3);
    neonLine(ctx, [[w - 15, mid], [w - 5, mid]], COLORS.violet, 1.5, 3);
    neonShape(ctx, [[w / 2 - 9, mid], [w / 2, mid - 6], [w / 2 + 9, mid], [w / 2, mid + 6]], HOT, COLORS.magenta, 1.5, 10);
  },

  // A hovering emitter whose beams hang down to just above a sliding runner.
  curtain(ctx, w, h) {
    for (const x of [8, w - 8]) {
      neonLine(ctx, [[x, 26], [x, h - 5]], COLORS.magenta, 4.5, 8);
      neonLine(ctx, [[x, 26], [x, h - 5]], HOT, 1.8, 0);
    }
    // Arrows pointing at the way out, underneath.
    for (let y = 44; y < h - 30; y += 27) {
      neonLine(ctx, [[w / 2 - 10, y], [w / 2, y + 11], [w / 2 + 10, y]], HOT, 4, 8);
    }
    neonLine(ctx, [[7, h - 2], [w - 7, h - 2]], HOT, 3, 9);
    neonShape(ctx, [[0, 8], [9, 0], [w - 9, 0], [w, 8], [w - 6, 26], [6, 26]], COLORS.violet, '#1c1040');
    neonShape(ctx, [[w / 2 - 8, 13], [w / 2, 8], [w / 2 + 8, 13], [w / 2, 18]], HOT, COLORS.magenta, 1.5, 8);
  },

  monolith(ctx, w, h) {
    neonShape(ctx, [[0, h], [0, 9], [10, 0], [w, 0], [w, h - 8], [w - 4, h]], COLORS.magenta, DARK, 2.5);
    neonLine(ctx, [[10, 14], [10, 34], [18, 42], [18, h - 6]], COLORS.magenta, 1.5, 3);
    neonLine(ctx, [[w - 9, 12], [w - 9, 26]], COLORS.violet, 3, 4);
    neonLine(ctx, [[w - 9, 36], [w - 9, h - 14]], COLORS.violet, 1.5, 3);
    neonLine(ctx, [[17, 11], [17, 18]], HOT, 2, 5);
  },
};

export function bakeObstacles(scene: Phaser.Scene): void {
  for (const definition of OBSTACLES) bakeObstacle(scene, definition);
}

function bakeObstacle(scene: Phaser.Scene, { kind, width, height }: ObstacleDefinition): void {
  const pad = OBSTACLE_PADDING;
  bake(scene, obstacleTexture(kind), width + pad * 2, height + pad * 2, (ctx) => {
    ctx.translate(pad, pad);
    PAINTERS[kind](ctx, width, height);
  });
}
