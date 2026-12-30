import * as Phaser from 'phaser';
import { BOOST, PICKUPS, PLAYER } from '../config/gameConfig';
import type { Obstacle } from '../entities/Obstacle';
import { Pickup, type PickupKind } from '../entities/Pickup';

const DESPAWN_X = -60;
const SLIDE_Y = -PLAYER.slideHeight / 2;
const BODY_Y = -PLAYER.hitbox.height / 2;

/** Lays out cells and shields around obstacles, then moves and recycles them. */
export class PickupManager {
  private readonly active: Pickup[] = [];
  /** On their way to the runner, who will collect them. */
  private readonly flying: Pickup[] = [];
  private readonly pool: Pickup[] = [];
  private nextShieldAt: number = PICKUPS.firstShieldAt;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layer: Phaser.GameObjects.Container,
  ) {}

  reset(): void {
    this.clear();
    this.nextShieldAt = PICKUPS.firstShieldAt;
  }

  /** Takes everything off the track. A shield that is lost comes back with the next obstacle. */
  clear(): void {
    if (this.active.some((pickup) => pickup.kind === 'shield')) this.nextShieldAt = 0;
    for (const pickup of this.active) this.recycle(pickup);
    this.active.length = 0;
    this.stopFlights();
  }

  stopFlights(): void {
    for (const pickup of this.flying) this.recycle(pickup);
    this.flying.length = 0;
  }

  /** Sends pickups to the runner: those of one obstacle, or all of them. */
  gather(owner?: Obstacle): void {
    const kept: Pickup[] = [];
    let count = 0;
    for (const pickup of this.active) {
      if (owner && pickup.owner !== owner) {
        kept.push(pickup);
        continue;
      }
      pickup.launch(count++ * PICKUPS.flightDelay);
      this.flying.push(pickup);
    }
    this.active.splice(0, this.active.length, ...kept);
  }

  /** Moves the flying pickups and reports each one that arrives. */
  fly(dt: number, playerY: number, onCollect: (kind: PickupKind, x: number, y: number) => void): void {
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const pickup = this.flying[i];
      if (!pickup.fly(dt, playerY)) continue;
      this.flying.splice(i, 1);
      this.recycle(pickup);
      onCollect(pickup.kind, pickup.x, pickup.y);
    }
  }

  /** A winding trail along a dash of `distance` pixels, all within reach of the running player. */
  placeTrail(distance: number): void {
    for (let i = 1; i <= BOOST.cells; i++) {
      const y = BODY_Y - 14 + Math.sin(i * 1.1) * 22;
      this.place('cell', PLAYER.x + 60 + ((distance - 60) * i) / BOOST.cells, y);
    }
  }

  /** Decorates a new obstacle and the free stretch of `gap` pixels behind it. */
  decorate(obstacle: Obstacle, gap: number, speed: number, elapsed: number, shieldHeld: boolean, richGaps: boolean): void {
    const shieldDue = elapsed >= this.nextShieldAt && !shieldHeld && !obstacle.isOverhead;
    if (shieldDue) this.nextShieldAt = elapsed + PICKUPS.shieldInterval;

    if (obstacle.isOverhead) this.placeLine(obstacle.x, SLIDE_Y, obstacle);
    else if (shieldDue || Math.random() < PICKUPS.arcChance) this.placeArc(obstacle.x, speed, shieldDue, obstacle);
    if (richGaps) this.fillGap(obstacle.right, gap, speed);
    else if (Math.random() < PICKUPS.lineChance) this.placeLine(obstacle.right + gap / 2, BODY_Y);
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
    for (const pickup of this.flying) pickup.animate(seconds);
  }

  /** Cells to jump for where there is nothing to hit, leaving time to land before the next obstacle. */
  private fillGap(start: number, gap: number, speed: number): void {
    const seconds = gap / speed;
    if (seconds > 2.6) this.placeLine(start + speed * 0.9, BODY_Y);
    if (seconds > 2) this.placeArc(start + gap - speed * 1.05, speed, false);
  }

  /** Follows the path of a well-timed jump, so the cells teach the timing. */
  private placeArc(centre: number, speed: number, withShield: boolean, owner: Obstacle | null = null): void {
    const half = PLAYER.airTime / 2;
    for (let i = -2; i <= 2; i++) {
      const time = i * PICKUPS.arcStep;
      const height = PLAYER.jumpHeight * (1 - (time / half) ** 2);
      this.place(withShield && i === 0 ? 'shield' : 'cell', centre + time * speed, BODY_Y - height, owner);
    }
  }

  private placeLine(centre: number, y: number, owner: Obstacle | null = null): void {
    for (let i = -1; i <= 1; i++) this.place('cell', centre + i * PICKUPS.lineSpacing, y, owner);
  }

  private place(kind: PickupKind, x: number, y: number, owner: Obstacle | null = null): void {
    const pickup = this.pool.pop() ?? this.create();
    pickup.activate(kind, x, y, owner);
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
