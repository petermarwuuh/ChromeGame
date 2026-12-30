/**
 * All gameplay tuning lives here.
 * Units: logical pixels, seconds, and logical pixels per second.
 */

export const VIEW = {
  /** The logical area that is always visible. Extra screen space extends it. */
  minWidth: 720,
  minHeight: 540,
  /** Upper bound for canvas pixels per logical pixel (sharpness vs. fill rate). */
  maxRenderScale: 2,
} as const;

export const PLAYER = {
  /** Fixed distance from the left edge, so resizing can never move the player into an obstacle. */
  x: 140,
  /** Peak of a jump with the button held. */
  jumpHeight: 150,
  /** Peak of the shortest tap. Must still clear every ground obstacle. */
  hopHeight: 98,
  /** Seconds from take-off to landing with the button held. */
  airTime: 0.66,
  /** A jump pressed this long before landing still counts. */
  jumpBuffer: 0.11,
  /** Slightly smaller than the artwork, so near misses feel fair. */
  hitbox: { width: 26, height: 68 },
  slideHeight: 34,
  minSlideTime: 0.42,
  /** Extra gravity when slide is pressed in the air. */
  dropFactor: 3,
} as const;

/** Share of a touch screen, from the left, that slides instead of jumping. */
export const TOUCH_SLIDE_ZONE = 0.4;

export interface DifficultyProfile {
  readonly startSpeed: number;
  readonly maxSpeed: number;
  readonly rampTime: number;
  readonly reactionTime: { readonly easy: number; readonly hard: number };
  readonly extraGapTime: { readonly easy: number; readonly hard: number };
  readonly firstObstacleDelay: number;
  readonly unlockScale: number;
  readonly startsShielded: boolean;
}

export const DIFFICULTY: DifficultyProfile = {
  startSpeed: 380,
  maxSpeed: 800,
  /** Seconds to close ~63% of the gap between start and max speed. */
  rampTime: 55,
  /** Ground time guaranteed between two jumps, from the easiest to the hardest moment. */
  reactionTime: { easy: 0.62, hard: 0.32 },
  /** Random extra time added on top of the guaranteed minimum. */
  extraGapTime: { easy: 0.9, hard: 0.6 },
  /** Breathing room before the first obstacle enters the screen. */
  firstObstacleDelay: 0.7,
  /** Stretches the times at which new obstacles unlock; 2 makes them appear twice as late. */
  unlockScale: 1,
  startsShielded: false,
};

/** Study mode: gentle enough that someone new to games still reaches several questions. */
export const STUDY_DIFFICULTY: DifficultyProfile = {
  startSpeed: 320,
  maxSpeed: 500,
  rampTime: 120,
  reactionTime: { easy: 3.2, hard: 1.4 },
  extraGapTime: { easy: 1, hard: 0.8 },
  firstObstacleDelay: 1.5,
  unlockScale: 3,
  /** The first mistake is free. */
  startsShielded: true,
};

export const STUDY = {
  /** An obstacle closer than this many seconds delays a zone question. */
  safeSeconds: 0.4,
  /** Pause between a crash and its revive question, so the crash can be seen. */
  fallSeconds: 0.6,
  countdownSeconds: 3,
  /** After this long without a reply the player may continue alone. */
  replyTimeoutMs: 90_000,
} as const;

export const SCORE = {
  /** Points per second at the starting speed; scales with speed. */
  pointsPerSecond: 12,
  cell: 2,
  nearMiss: 5,
  /** Awarded for a shield picked up while one is already active. */
  spareShield: 25,
} as const;

export const COMBO = {
  /** Every this many links raise the multiplier by one. */
  linksPerLevel: 8,
  maxMultiplier: 5,
  /** Seconds without a new link before the chain breaks. */
  timeout: 3.4,
} as const;

/** Clearing an obstacle with less room than this counts as a near miss. */
export const NEAR_MISS_CLEARANCE = 16;

export const PICKUPS = {
  /** Chance of cells above an obstacle, and on the ground after it. */
  arcChance: 0.7,
  lineChance: 0.45,
  /** Seconds of travel between the cells of an arc. */
  arcStep: 0.095,
  lineSpacing: 42,
  reach: { x: 32, y: 50 },
  firstShieldAt: 16,
  shieldInterval: 28,
} as const;

/** Scenery drawn past every screen edge, so camera shake never exposes a gap. */
export const OVERSCAN = 24;

/** World speed while the menu is showing. */
export const CRUISE_SPEED = 170;

/** Longest frame that is simulated; anything longer (tab switch, stall) is dropped. */
export const MAX_FRAME_SECONDS = 0.1;
/** Frames are simulated in slices no longer than this, so fast obstacles cannot tunnel. */
export const MAX_STEP_SECONDS = 1 / 60;

/** Ignore "restart" keys this long after a crash, so a late jump press does not skip the results. */
export const RESTART_LOCK_MS = 400;

export const STORAGE_KEYS = {
  bestScore: 'nexorun.bestScore',
  studyBestScore: 'nexorun.study.bestScore',
  muted: 'nexorun.muted',
  totalCells: 'nexorun.totalCells',
  skin: 'nexorun.skin',
} as const;
