import * as Phaser from 'phaser';
import type { Skin, SkinColors } from '../config/skins';
import { bake, neonLine, neonShape, trace, type Point } from './bake';

/**
 * The runner is a jointed figure posed with simple forward kinematics.
 * Angles are radians from straight down; positive swings forward.
 */
interface Pose {
  readonly lean: number;
  /** [thigh, knee bend] for the near and far leg. */
  readonly legs: readonly [readonly [number, number], readonly [number, number]];
  /** [upper arm, elbow bend] for the near and far arm. */
  readonly arms: readonly [readonly [number, number], readonly [number, number]];
  readonly scarf: number;
}

export const RUN_FRAMES = 12;
export const RUNNER_FRAME = { rise: RUN_FRAMES, fall: RUN_FRAMES + 1, crash: RUN_FRAMES + 2, slide: RUN_FRAMES + 3 } as const;

const CELL = 128;
const BASELINE = 112;
const CENTER_X = 68;
/** Sprite origin that puts the soles of the feet on the sprite position. */
export const RUNNER_ORIGIN = { x: CENTER_X / CELL, y: BASELINE / CELL } as const;

const THIGH = 18;
const SHIN = 19;
const TORSO = 25;
const ARM = 12;

const swing = ([x, y]: Point, angle: number, length: number): Point => [
  x + Math.sin(angle) * length,
  y + Math.cos(angle) * length,
];

function runPose(phase: number): Pose {
  const leg = (p: number): [number, number] => [0.18 + 0.82 * Math.sin(p), 0.22 + 1.35 * Math.max(0, Math.cos(p))];
  const arm = (p: number): [number, number] => [-0.1 - 0.85 * Math.sin(p), 1.45];
  return {
    lean: 0.24,
    legs: [leg(phase), leg(phase + Math.PI)],
    arms: [arm(phase), arm(phase + Math.PI)],
    scarf: phase,
  };
}

const RISE: Pose = {
  lean: 0.18,
  legs: [[1.25, 1.75], [-0.45, 0.75]],
  arms: [[-1.0, 1.1], [1.3, 1.0]],
  scarf: 1,
};
const FALL: Pose = {
  lean: 0.12,
  legs: [[0.75, 0.55], [-0.25, 1.2]],
  arms: [[-1.7, 0.6], [1.7, 0.5]],
  scarf: 3.4,
};
const CRASH: Pose = {
  lean: -0.75,
  legs: [[1.1, 0.3], [0.55, 1.1]],
  arms: [[1.9, 0.3], [2.5, 0.4]],
  scarf: 5,
};

const SLIDE: Pose = {
  lean: -1.12,
  legs: [[1.5, 0.05], [1.95, 1.45]],
  arms: [[-0.5, 0.5], [2.4, 0.5]],
  scarf: 2,
};

export const runnerTexture = (skin: Skin): string => `runner-${skin.id}`;

export function bakeRunner(scene: Phaser.Scene, skin: Skin): void {
  const poses = Array.from({ length: RUN_FRAMES }, (_, i) => runPose((i / RUN_FRAMES) * Math.PI * 2));
  poses.push(RISE, FALL, CRASH, SLIDE);

  const texture = bake(scene, runnerTexture(skin), CELL * poses.length, CELL, (ctx) => {
    poses.forEach((pose, index) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(index * CELL, 0, CELL, CELL);
      ctx.clip();
      ctx.translate(index * CELL, 0);
      drawRunner(ctx, pose, skin.colors);
      ctx.restore();
    });
  });

  const pixels = texture.width / poses.length;
  poses.forEach((_, index) => texture.add(index, 0, index * pixels, 0, pixels, pixels));
}

function drawRunner(ctx: CanvasRenderingContext2D, pose: Pose, colors: SkinColors): void {
  // Solve the legs from a hip at the origin, then lift the body so the lowest foot touches the ground.
  const solved = pose.legs.map(([thigh, bend]) => {
    const knee = swing([0, 0], thigh, THIGH);
    return { knee, foot: swing(knee, thigh - bend, SHIN), ankle: thigh - bend };
  });
  const hipY = BASELINE - 4 - Math.max(...solved.map((leg) => leg.foot[1]));
  const hip: Point = [CENTER_X - 3, hipY];
  const place = ([x, y]: Point): Point => [x + hip[0], y + hip[1]];
  const shoulder: Point = [hip[0] + Math.sin(pose.lean) * TORSO, hip[1] - Math.cos(pose.lean) * TORSO];

  const drawLeg = (index: 0 | 1, color: string, fill: string) => {
    const leg = solved[index];
    const foot = place(leg.foot);
    const toe = swing(foot, leg.ankle + Math.PI / 2, 7);
    drawLimb(ctx, [hip, place(leg.knee), foot, toe], color, fill, 9);
  };
  const drawArm = (index: 0 | 1, color: string, fill: string) => {
    const [upper, bend] = pose.arms[index];
    const elbow = swing(shoulder, upper + pose.lean, ARM);
    drawLimb(ctx, [shoulder, elbow, swing(elbow, upper + pose.lean + bend, ARM)], color, fill, 7.5);
  };

  drawArm(1, colors.far, colors.farFill);
  drawLeg(1, colors.far, colors.farFill);
  drawScarf(ctx, shoulder, pose.scarf, colors.far);
  drawTorso(ctx, hip, shoulder, pose.lean, colors);
  drawLeg(0, colors.near, colors.nearFill);
  drawHead(ctx, shoulder, pose.lean, colors);
  drawArm(0, colors.near, colors.nearFill);
}

function drawLimb(ctx: CanvasRenderingContext2D, joints: readonly Point[], color: string, fill: string, width: number): void {
  neonLine(ctx, joints, color, width, 4);
  neonLine(ctx, joints, fill, width - 3, 0);
}

function drawTorso(ctx: CanvasRenderingContext2D, hip: Point, shoulder: Point, lean: number, colors: SkinColors): void {
  const across = (point: Point, offset: number): Point => [
    point[0] + Math.cos(lean) * offset,
    point[1] + Math.sin(lean) * offset,
  ];
  const outline = [across(hip, -6), across(shoulder, -10), across(shoulder, 10), across(hip, 6)];
  neonShape(ctx, outline, colors.near, colors.nearFill, 2, 5);

  // Power core.
  const core: Point = [(hip[0] + shoulder[0] * 2) / 3 + 2, (hip[1] + shoulder[1] * 2) / 3];
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = colors.near;
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(core[0], core[1], 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHead(ctx: CanvasRenderingContext2D, shoulder: Point, lean: number, colors: SkinColors): void {
  ctx.save();
  ctx.translate(shoulder[0] + Math.sin(lean) * 14, shoulder[1] - Math.cos(lean) * 12);
  ctx.rotate(lean * 0.5);
  // Swept helmet with a rear fin.
  neonShape(
    ctx,
    [[-17, -10], [-5, -12], [6, -11], [12, -3], [10, 6], [2, 9], [-8, 7], [-10, -2]],
    colors.near,
    colors.nearFill,
    2,
    5,
  );
  neonShape(ctx, [[0, -5], [11, -3.5], [10, 2.5], [2, 2]], '#ffffff', '#c9f8ff', 1, 5);
  ctx.restore();
}

function drawScarf(ctx: CanvasRenderingContext2D, anchor: Point, phase: number, color: string): void {
  for (const [length, offset, width] of [[46, 0, 5], [34, 1.3, 3.5]]) {
    const points: Point[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      points.push([
        anchor[0] - 2 - t * length,
        anchor[1] + 1 + t * offset * 8 + Math.sin(phase + offset - t * 5) * 5 * t,
      ]);
    }
    const end = anchor[0] - length;
    const gradient = ctx.createLinearGradient(anchor[0], 0, end, 0);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, `${color}00`);
    ctx.save();
    trace(ctx, points);
    ctx.strokeStyle = gradient;
    ctx.lineWidth = width;
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.restore();
  }
}
