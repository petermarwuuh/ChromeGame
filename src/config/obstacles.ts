export type ObstacleKind = 'shards' | 'pylon' | 'fence' | 'drone' | 'monolith' | 'curtain';

export interface ObstacleDefinition {
  readonly kind: ObstacleKind;
  readonly width: number;
  readonly height: number;
  /** Distance between the ground and the underside. */
  readonly elevation: number;
  /** How far the hitbox is inset from the artwork on the sides and top. */
  readonly inset: number;
  /** Seconds into a run before this obstacle may appear. */
  readonly unlockAt: number;
  readonly weight: number;
  /** Must be slid under: hangs above the ground and is too tall to jump. */
  readonly overhead?: boolean;
}

/**
 * Ground obstacles are cleared by any jump: keep `elevation + height` below
 * PLAYER.hopHeight, and widths modest. Overhead ones need an elevation between
 * PLAYER.slideHeight and the standing height, and a top above PLAYER.jumpHeight.
 */
export const OBSTACLES: readonly ObstacleDefinition[] = [
  { kind: 'shards', width: 62, height: 40, elevation: 0, inset: 9, unlockAt: 0, weight: 3 },
  { kind: 'pylon', width: 28, height: 60, elevation: 0, inset: 4, unlockAt: 0, weight: 3 },
  { kind: 'fence', width: 70, height: 50, elevation: 0, inset: 5, unlockAt: 10, weight: 2 },
  { kind: 'drone', width: 56, height: 34, elevation: 20, inset: 6, unlockAt: 18, weight: 2 },
  { kind: 'monolith', width: 38, height: 76, elevation: 0, inset: 4, unlockAt: 30, weight: 2 },
  { kind: 'curtain', width: 52, height: 180, elevation: 46, inset: 6, unlockAt: 14, weight: 3, overhead: true },
];
