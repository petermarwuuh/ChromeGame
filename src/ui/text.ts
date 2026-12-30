import * as Phaser from 'phaser';
import { VIEW } from '../config/gameConfig';
import { COLORS, FONT_FAMILY } from '../config/theme';

export interface LabelOptions {
  readonly size: number;
  readonly color?: string;
  readonly weight?: 500 | 700;
  readonly spacing?: number;
}

/** Text in the game's typeface, rendered at full canvas resolution. */
export function createLabel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  value: string,
  { size, color = COLORS.text, weight = 500, spacing = 0 }: LabelOptions,
): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, value, {
      fontFamily: `${FONT_FAMILY}, sans-serif`,
      fontSize: `${size}px`,
      fontStyle: String(weight),
      color,
      resolution: VIEW.maxRenderScale,
    })
    .setLetterSpacing(spacing)
    .setOrigin(0.5);
}
