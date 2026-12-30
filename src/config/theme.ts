/** Colour language: cyan is you, magenta is danger, gold is a reward. */
export const COLORS = {
  void: '#05060f',
  navy: '#0a0f26',
  panel: '#0b1230',
  cyan: '#22e6ff',
  violet: '#8b5cff',
  magenta: '#ff2e9a',
  gold: '#ffd23e',
  text: '#e8f6ff',
  muted: '#93a4cf',
} as const;

export const FONT_FAMILY = 'Oxanium';

/** '#rrggbb' to the numeric form Phaser's Graphics and tints expect. */
export function hex(color: string): number {
  return Number.parseInt(color.slice(1), 16);
}
