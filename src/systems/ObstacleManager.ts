import * as Phaser from 'phaser';
import { NEAR_MISS_CLEARANCE, PLAYER } from '../config/gameConfig';
import { OBSTACLES, type ObstacleDefinition } from '../config/obstacles';
import { Obstacle } from '../entities/Obstacle';
import type { DifficultyManager } from './DifficultyManager';

/** Distance beyond the right edge at which obstacles appear, hiding their glow. */
const SPAWN_MARGIN = 60;
const DESPAWN_X = -120;

/**
 * Spawns, moves and recycles obstacles.
 *
 * Fairness: every gap is measured in time, not pixels. It always covers one
 * complete jump plus a guaranteed reaction window on the ground, so any
 * sequence can be cleared at any speed.
 */
export class ObstacleManager {
  /** Ordered left to right. */
  private readonly active: Obstacle[] = [];
  private readonly pool: Obstacle[] = [];
  private nextLeft = 0;
  private previous: ObstacleDefinition | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layer: Phaser.GameObjects.Container,
    /** Called for each new obstacle with the free distance that follows it. */
    private readonly onSpawn: (obstacle: Obstacle, gap: number) => void,
  ) {}

  get obstacles(): readonly Obstacle[] {
    return this.active;
  }

  /** Clears the track and prepares the first spawn just outside the view. */
  reset(viewWidth: number, { profile }: DifficultyManager): void {
    this.clear();
    this.previous = null;
    this.nextLeft = viewWidth + SPAWN_MARGIN + profile.startSpeed * profile.firstObstacleDelay;
  }

  /** Empties the track. The next obstacle still arrives from beyond the right edge. */
  clear(): void {
    for (const obstacle of this.active) this.recycle(obstacle);
    this.active.length = 0;
  }

  /** Keeps the track free for at least `distance` pixels in front of the runner. */
  holdBack(distance: number): void {
    this.nextLeft = Math.max(this.nextLeft, PLAYER.x + distance);
  }

  /** True when the next obstacle must be slid under and is closer than `distance` pixels. */
  isOverheadWithin(distance: number): boolean {
    const next = this.active.find((obstacle) => !obstacle.passed);
    return next !== undefined && next.isOverhead && next.left - PLAYER.x < distance;
  }

  /** True when nothing overlaps the runner or will reach them within `distance` pixels. */
  isClearFor(distance: number): boolean {
    const reach = PLAYER.x + PLAYER.hitbox.width / 2 + distance;
    const tail = PLAYER.x - PLAYER.hitbox.width / 2;
    return this.active.every((obstacle) => obstacle.right < tail || obstacle.left > reach);
  }

  step(dt: number, difficulty: DifficultyManager, viewWidth: number): void {
    const distance = difficulty.speed * dt;
    this.nextLeft -= distance;
    for (const obstacle of this.active) obstacle.x -= distance;

    if (this.active.length > 0 && this.active[0].x < DESPAWN_X) {
      this.recycle(this.active.shift()!);
    }
    if (this.nextLeft <= viewWidth + SPAWN_MARGIN) this.spawn(difficulty);
  }

  animate(seconds: number): void {
    for (const obstacle of this.active) obstacle.animate(seconds);
  }

  findHit(playerY: number, bodyHeight: number): Obstacle | null {
    for (const obstacle of this.active) {
      if (obstacle.hits(playerY, bodyHeight)) return obstacle;
    }
    return null;
  }

  /** Marks obstacles the runner has cleared. Returns true if one was a near miss. */
  checkNearMiss(): boolean {
    for (const obstacle of this.active) {
      if (obstacle.passed || obstacle.right > PLAYER.x - PLAYER.hitbox.width / 2) continue;
      obstacle.passed = true;
      if (obstacle.clearance < NEAR_MISS_CLEARANCE) return true;
    }
    return false;
  }

  /** Takes a destroyed obstacle off the track. */
  remove(obstacle: Obstacle): void {
    const index = this.active.indexOf(obstacle);
    if (index < 0) return;
    this.active.splice(index, 1);
    this.recycle(obstacle);
  }

  private spawn(difficulty: DifficultyManager): void {
    const definition = this.pick(difficulty.elapsed / difficulty.profile.unlockScale);
    const obstacle = this.pool.pop() ?? this.create();
    obstacle.activate(definition, this.nextLeft);
    this.active.push(obstacle);
    this.previous = definition;
    const gap = this.gap(difficulty);
    this.nextLeft = obstacle.right + gap;
    this.onSpawn(obstacle, gap);
  }

  private gap({ level, speed, profile }: DifficultyManager): number {
    const { reactionTime, extraGapTime } = profile;
    const guaranteed = PLAYER.airTime + Phaser.Math.Linear(reactionTime.easy, reactionTime.hard, level);
    const extra = Math.random() * Phaser.Math.Linear(extraGapTime.easy, extraGapTime.hard, level);
    return speed * (guaranteed + extra);
  }

  /** Weighted choice among unlocked obstacles; an immediate repeat is half as likely. */
  private pick(elapsed: number): ObstacleDefinition {
    const weightOf = (definition: ObstacleDefinition): number => {
      if (definition.unlockAt > elapsed) return 0;
      return definition === this.previous ? definition.weight / 2 : definition.weight;
    };
    let total = 0;
    for (const definition of OBSTACLES) total += weightOf(definition);
    let roll = Math.random() * total;
    for (const definition of OBSTACLES) {
      roll -= weightOf(definition);
      if (roll < 0) return definition;
    }
    return OBSTACLES[0];
  }

  private create(): Obstacle {
    const obstacle = new Obstacle(this.scene);
    this.layer.add(obstacle);
    return obstacle;
  }

  private recycle(obstacle: Obstacle): void {
    obstacle.deactivate();
    this.pool.push(obstacle);
  }
}
