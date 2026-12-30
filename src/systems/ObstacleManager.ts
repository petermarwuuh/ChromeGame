import * as Phaser from 'phaser';
import { DIFFICULTY, PLAYER } from '../config/gameConfig';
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
  ) {}

  get obstacles(): readonly Obstacle[] {
    return this.active;
  }

  /** Clears the track and prepares the first spawn just outside the view. */
  reset(viewWidth: number): void {
    for (const obstacle of this.active) this.recycle(obstacle);
    this.active.length = 0;
    this.previous = null;
    this.nextLeft = viewWidth + SPAWN_MARGIN + DIFFICULTY.startSpeed * DIFFICULTY.firstObstacleDelay;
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

  hitsPlayer(playerY: number): boolean {
    for (const obstacle of this.active) {
      if (obstacle.hits(playerY)) return true;
    }
    return false;
  }

  private spawn(difficulty: DifficultyManager): void {
    const definition = this.pick(difficulty.elapsed);
    const obstacle = this.pool.pop() ?? this.create();
    obstacle.activate(definition, this.nextLeft);
    this.active.push(obstacle);
    this.previous = definition;
    this.nextLeft = obstacle.right + this.gap(difficulty);
  }

  private gap({ level, speed }: DifficultyManager): number {
    const { reactionTime, extraGapTime } = DIFFICULTY;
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
