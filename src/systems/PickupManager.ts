import * as Phaser from 'phaser';
import { PICKUPS, PLAYER } from '../config/gameConfig';
import type { Obstacle } from '../entities/Obstacle';
import { Pickup, type PickupKind } from '../entities/Pickup';

const DESPAWN_X = -60;
const SLIDE_Y = -PLAYER.slideHeight / 2;
const BODY_Y = -PLAYER.hitbox.height / 2;

/** Lays out cells and shields around obstacles, then moves and recycles them. */
export class PickupManager {
  private readonly active: Pickup[] = [];
  private readonly pool: Pickup[] = [];
  private nextShieldAt: number = PICKUPS.firstShieldAt;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layer: Phaser.GameObjects.Container,
  ) {}

  reset(): void {
    for (const pickup of this.active) this.recycle(pickup);
    this.active.length = 0;
    this.nextShieldAt = PICKUPS.firstShieldAt;
  }

  /** Decorates a new obstacle and the free stretch of `gap` pixels behind it. */
  decorate(obstacle: Obstacle, gap: number, speed: number, elapsed: number, shieldHeld: boolean): void {
    const shieldDue = elapsed >= this.nextShieldAt && !shieldHeld && !obstacle.isOverhead;
    if (shieldDue) this.nextShieldAt = elapsed + PICKUPS.shieldInterval;

    if (obstacle.isOverhead) this.placeLine(obstacle.x, SLIDE_Y);
    else if (shieldDue || Math.random() < PICKUPS.arcChance) this.placeArc(obstacle.x, speed, shieldDue);
    if (Math.random() < PICKUPS.lineChance) this.placeLine(obstacle.right + gap / 2, BODY_Y);
  }

  step(distance: number): void {
    for (const pickup of this.active) pickup.x -= distance;
    while (this.active.length > 0 && this.active[0].x < DESPAWN_X) this.recycle(this.active.shift()!);
  }

  /** Removes everything the runner is touching and reports each one. */
  collect(playerY: number, onCollect: (kind: PickupKind, x: number, y: number) => void): void {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const pickup = this.active[i];
      if (!pickup.touches(playerY)) continue;
      this.active.splice(i, 1);
      this.recycle(pickup);
      onCollect(pickup.kind, pickup.x, pickup.y);
    }
  }

  animate(seconds: number): void {
    for (const pickup of this.active) pickup.animate(seconds);
  }

  /** Follows the path of a well-timed jump, so the cells teach the timing. */
  private placeArc(centre: number, speed: number, withShield: boolean): void {
    const half = PLAYER.airTime / 2;
    for (let i = -2; i <= 2; i++) {
      const time = i * PICKUPS.arcStep;
      const height = PLAYER.jumpHeight * (1 - (time / half) ** 2);
      this.place(withShield && i === 0 ? 'shield' : 'cell', centre + time * speed, BODY_Y - height);
    }
  }

  private placeLine(centre: number, y: number): void {
    for (let i = -1; i <= 1; i++) this.place('cell', centre + i * PICKUPS.lineSpacing, y);
  }

  private place(kind: PickupKind, x: number, y: number): void {
    const pickup = this.pool.pop() ?? this.create();
    pickup.activate(kind, x, y);
    this.active.push(pickup);
  }

  private create(): Pickup {
    const pickup = new Pickup(this.scene);
    this.layer.add(pickup);
    return pickup;
  }

  private recycle(pickup: Pickup): void {
    pickup.deactivate();
    this.pool.push(pickup);
  }
}
