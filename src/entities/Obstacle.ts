import * as Phaser from 'phaser';
import { PLAYER } from '../config/gameConfig';
import { OBSTACLES, type ObstacleDefinition } from '../config/obstacles';
import { TEXTURE_SCALE } from '../graphics/bake';
import { OBSTACLE_PADDING, obstacleTexture } from '../graphics/obstacleArt';

/** A reusable obstacle. `x` is its centre; `y` is relative to the ground. */
export class Obstacle extends Phaser.GameObjects.Image {
  /** Set once the runner is safely past. */
  passed = false;
  private definition: ObstacleDefinition = OBSTACLES[0];
  private closest = Infinity;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0, obstacleTexture(OBSTACLES[0].kind));
    this.setScale(1 / TEXTURE_SCALE);
  }

  get left(): number {
    return this.x - this.definition.width / 2;
  }

  get right(): number {
    return this.x + this.definition.width / 2;
  }

  activate(definition: ObstacleDefinition, left: number): void {
    this.definition = definition;
    this.passed = false;
    this.closest = Infinity;
    this.setTexture(obstacleTexture(definition.kind));
    const paddedHeight = definition.height + OBSTACLE_PADDING * 2;
    this.setOrigin(0.5, (definition.height + OBSTACLE_PADDING) / paddedHeight);
    this.setPosition(left + definition.width / 2, -definition.elevation);
    this.setAlpha(1).setVisible(true).setActive(true);
  }

  deactivate(): void {
    this.setVisible(false).setActive(false);
  }

  /** Cosmetic only: hover and flicker never change the hitbox. */
  animate(seconds: number): void {
    const { elevation } = this.definition;
    if (elevation > 0 && !this.isOverhead) this.y = -elevation + Math.sin(seconds * 5) * 2.5;
    this.alpha = 0.92 + Math.sin(seconds * 17 + this.definition.width) * 0.08;
  }

  get isOverhead(): boolean {
    return this.definition.overhead === true;
  }

  /** Smallest gap left above the obstacle while the runner was over it. */
  get clearance(): number {
    return this.closest;
  }

  hits(playerY: number, bodyHeight: number): boolean {
    const { width, height, elevation, inset } = this.definition;
    const halfReach = width / 2 - inset + PLAYER.hitbox.width / 2;
    if (Math.abs(this.x - PLAYER.x) >= halfReach) return false;

    const top = -(elevation + height - inset);
    const bottom = -elevation;
    if (!this.isOverhead) this.closest = Math.min(this.closest, top - playerY);
    return playerY > top && playerY - bodyHeight < bottom;
  }
}
