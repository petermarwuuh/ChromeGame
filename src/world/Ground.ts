import * as Phaser from 'phaser';
import { OVERSCAN } from '../config/gameConfig';
import { COLORS, hex } from '../config/theme';
import { ZONES, type ZonePalette } from '../config/zones';
import type { Viewport } from '../core/viewport';

const SPACING = 72;
const ROWS = 7;
/** How much further apart the grid lines are at the bottom than at the running edge. */
const SPREAD = 2.6;

/** The glowing running edge and the perspective grid beneath it. */
export class Ground {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private width = 0;
  private height = 0;
  private groundY = 0;
  private offset = 0;
  private palette: ZonePalette = ZONES[0].palette;

  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(-20);
  }

  layout({ width, height, groundY }: Viewport): void {
    this.width = width;
    this.height = height;
    this.groundY = groundY;
    this.draw();
  }

  /** The palette is read on every draw, so passing a live object animates the colours. */
  usePalette(palette: ZonePalette): void {
    this.palette = palette;
  }

  scroll(distance: number): void {
    this.offset = (this.offset + distance) % SPACING;
    this.draw();
  }

  private draw(): void {
    const { graphics: g, width, height, groundY } = this;
    const depth = height - groundY + OVERSCAN;
    const left = -OVERSCAN;
    const right = width + OVERSCAN;
    const { grid, edge, floor } = this.palette;

    g.clear();
    g.fillStyle(hex(COLORS.void)).fillRect(left, groundY, right - left, depth);
    g.fillGradientStyle(floor, floor, hex(COLORS.void), hex(COLORS.void), 1);
    g.fillRect(left, groundY, right - left, Math.min(depth, 160));

    // Lines running towards the viewer move with the world at the running edge.
    const centre = width / 2;
    const half = Math.ceil((centre + OVERSCAN) / SPACING) + 1;
    g.lineStyle(1.5, grid, 0.3);
    for (let i = -half; i <= half; i++) {
      const x = i * SPACING - this.offset;
      g.lineBetween(centre + x, groundY, centre + x * SPREAD, groundY + depth);
    }
    for (let row = 1; row <= ROWS; row++) {
      const t = (row / ROWS) ** 2;
      g.lineStyle(1.5, grid, 0.34 - t * 0.2);
      g.lineBetween(left, groundY + t * depth, right, groundY + t * depth);
    }

    // Layered strips give the edge a soft glow without a full-screen effect.
    g.fillStyle(edge, 0.07).fillRect(left, groundY - 7, right - left, 16);
    g.fillStyle(edge, 0.16).fillRect(left, groundY - 3, right - left, 8);
    g.fillStyle(edge, 1).fillRect(left, groundY, right - left, 2.5);
  }
}
