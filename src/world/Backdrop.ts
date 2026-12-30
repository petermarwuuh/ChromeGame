import * as Phaser from 'phaser';
import { OVERSCAN } from '../config/gameConfig';
import { COLORS, hex } from '../config/theme';
import type { ZonePalette } from '../config/zones';
import type { Viewport } from '../core/viewport';
import { TEXTURE_SCALE } from '../graphics/bake';
import { SKYLINE } from '../graphics/skylineArt';
import { TEXTURES } from '../graphics/textures';

const STAR_COUNT = 46;
const wrap = (value: number, size: number): number => ((value % size) + size) % size;

/** A skyline strip repeated often enough to cover the view, scrolling at a fraction of world speed. */
class SkylineLayer {
  private readonly tiles: Phaser.GameObjects.Image[] = [];
  private offset = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly texture: string,
    private readonly factor: number,
    private readonly depth: number,
  ) {}

  layout(viewWidth: number, groundY: number): void {
    const needed = Math.ceil((viewWidth + OVERSCAN * 2) / SKYLINE.width) + 1;
    while (this.tiles.length < needed) {
      const tile = this.scene.add.image(0, 0, this.texture);
      this.tiles.push(tile.setOrigin(0, 1).setScale(1 / TEXTURE_SCALE).setDepth(this.depth));
    }
    this.tiles.forEach((tile, index) => tile.setY(groundY).setVisible(index < needed));
    this.scroll(0);
  }

  tint(color: number): void {
    for (const tile of this.tiles) tile.setTint(color);
  }

  scroll(distance: number): void {
    this.offset = wrap(this.offset + distance * this.factor, SKYLINE.width);
    for (let i = 0; i < this.tiles.length; i++) this.tiles[i].x = i * SKYLINE.width - this.offset - OVERSCAN;
  }
}

/** Sky, stars, orbital ring and two parallax skylines. */
export class Backdrop {
  private readonly skyUpper: Phaser.GameObjects.Image;
  private readonly skyLower: Phaser.GameObjects.Image;
  private readonly ring: Phaser.GameObjects.Image;
  private readonly stars: Phaser.GameObjects.Image[] = [];
  private readonly far: SkylineLayer;
  private readonly near: SkylineLayer;
  private readonly lights: SkylineLayer;
  private viewWidth = 0;

  constructor(scene: Phaser.Scene) {
    this.skyUpper = scene.add.image(0, 0, TEXTURES.sky).setOrigin(0).setDepth(-60);
    this.skyLower = scene.add.image(0, 0, TEXTURES.sky).setOrigin(0).setDepth(-60);
    this.ring = scene.add.image(0, 0, TEXTURES.ring).setDepth(-50).setScale(1 / TEXTURE_SCALE);

    const random = new Phaser.Math.RandomDataGenerator(['nexo-stars']);
    for (let i = 0; i < STAR_COUNT; i++) {
      const closeness = random.realInRange(0.3, 1);
      const star = scene.add
        .image(0, 0, TEXTURES.spark)
        .setDepth(-55)
        .setScale(closeness * 0.22)
        .setAlpha(closeness * 0.8)
        .setTint(hex(random.pick([COLORS.text, COLORS.text, COLORS.cyan, COLORS.violet])));
      star.setData({ u: random.frac(), v: random.frac(), factor: closeness * 0.03 });
      this.stars.push(star);
    }

    this.far = new SkylineLayer(scene, TEXTURES.skylineFar, 0.08, -40);
    this.near = new SkylineLayer(scene, TEXTURES.skylineNear, 0.24, -30);
    this.lights = new SkylineLayer(scene, TEXTURES.skylineLights, 0.24, -29);
  }

  layout({ width, groundY }: Viewport): void {
    this.viewWidth = width;
    const middle = groundY * 0.55;
    this.skyUpper.setPosition(-OVERSCAN, -OVERSCAN).setDisplaySize(width + OVERSCAN * 2, middle + OVERSCAN);
    this.skyLower.setPosition(-OVERSCAN, middle).setDisplaySize(width + OVERSCAN * 2, groundY - middle);
    this.ring.setPosition(width * 0.8, groundY - 262);
    for (const star of this.stars) {
      star.setPosition(star.getData('u') * width, star.getData('v') * (groundY - 120));
    }
    this.far.layout(width, groundY);
    this.near.layout(width, groundY);
    this.lights.layout(width, groundY);
  }

  recolor({ skyTop, skyMiddle, skyLow, ring, farCity, cityLights }: ZonePalette): void {
    this.skyUpper.setTint(skyTop, skyTop, skyMiddle, skyMiddle);
    this.skyLower.setTint(skyMiddle, skyMiddle, skyLow, skyLow);
    this.ring.setTint(ring);
    this.far.tint(farCity);
    this.lights.tint(cityLights);
  }

  scroll(distance: number): void {
    for (const star of this.stars) {
      star.x = wrap(star.x - distance * star.getData('factor'), this.viewWidth);
    }
    this.far.scroll(distance);
    this.near.scroll(distance);
    this.lights.scroll(distance);
  }
}
