import * as Phaser from 'phaser';
import { COLORS } from '../config/theme';
import { bake, neonLine, type Point } from './bake';

export const LOGO_SIZE = { width: 560, height: 116 } as const;

const W = 0.72; // Glyph width relative to its height.
const C = 0.2; // Corner cut.

/** Custom angular lettering; coordinates are relative to the glyph height. */
const GLYPHS: Record<string, readonly (readonly Point[])[]> = {
  N: [[[0, 1], [0, 0], [W, 1], [W, 0]]],
  E: [[[W, 0], [C, 0], [0, C], [0, 1], [W, 1]], [[0.22, 0.5], [W - 0.08, 0.5]]],
  X: [[[0, 0], [W, 1]], [[W, 0], [0.45, 0.375]], [[0.27, 0.625], [0, 1]]],
  O: [[[C, 0], [W, 0], [W, 1 - C], [W - C, 1], [0, 1], [0, C], [C, 0], [C + 0.1, 0]]],
  R: [[[0, 1], [0, 0], [W - C, 0], [W, C], [W, 0.56], [0.22, 0.56]], [[0.4, 0.56], [W, 1]]],
  U: [[[0, 0], [0, 1 - C], [C, 1], [W, 1], [W, 0]]],
};

export function bakeLogo(scene: Phaser.Scene, key: string): void {
  bake(scene, key, LOGO_SIZE.width, LOGO_SIZE.height, (ctx) => {
    const size = 66;
    const advance = 72;
    const skew = -0.16;
    const inkWidth = advance * 6 + size * W;
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'butt';
    ctx.transform(1, 0, skew, 1, (LOGO_SIZE.width - inkWidth - skew * size) / 2, 25);

    [...'NEXORUN'].forEach((letter, index) => {
      const color = index < 4 ? COLORS.cyan : COLORS.magenta;
      for (const stroke of GLYPHS[letter]) {
        const points = stroke.map(([x, y]): Point => [index * advance + x * size, y * size]);
        neonLine(ctx, points, color, 9, 9);
        neonLine(ctx, points, '#ffffff', 1.5, 0);
      }
    });
  });
}
