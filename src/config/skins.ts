export interface SkinColors {
  /** Outline and fill of the near side. */
  readonly near: string;
  readonly nearFill: string;
  /** Outline and fill of the far side; the scarf and jump trail use the outline. */
  readonly far: string;
  readonly farFill: string;
}

export interface Skin {
  readonly id: string;
  readonly name: string;
  /** Total cells collected, over all runs, needed to unlock it. Cells are never spent. */
  readonly cells: number;
  readonly colors: SkinColors;
}

/** Ordered by price. Magenta is left out because it always means danger. */
export const SKINS: readonly Skin[] = [
  { id: 'nova', name: 'NOVA', cells: 0, colors: { near: '#22e6ff', nearFill: '#1b4a86', far: '#8b5cff', farFill: '#2c1f63' } },
  { id: 'jade', name: 'JADE', cells: 100, colors: { near: '#4dffa6', nearFill: '#126647', far: '#18b8a6', farFill: '#0b3f42' } },
  { id: 'ember', name: 'EMBER', cells: 300, colors: { near: '#ff9a3d', nearFill: '#83350f', far: '#ff5533', farFill: '#571810' } },
  { id: 'frost', name: 'FROST', cells: 700, colors: { near: '#f2fbff', nearFill: '#5d86ab', far: '#6fc3ff', farFill: '#234a75' } },
  { id: 'royal', name: 'ROYAL', cells: 1500, colors: { near: '#ffd23e', nearFill: '#765006', far: '#b48cff', farFill: '#3d2378' } },
];
