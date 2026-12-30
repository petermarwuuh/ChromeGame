import * as Phaser from 'phaser';
import { bakeTextures } from '../graphics/textures';
import { SCENES } from './sceneKeys';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.boot);
  }

  create(): void {
    bakeTextures(this);
    this.scene.start(SCENES.game);
  }
}
