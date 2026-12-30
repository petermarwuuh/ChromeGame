import * as Phaser from 'phaser';
import { COLORS } from '../config/theme';
import { skins } from '../core/services';
import { Button } from './Button';
import { createLabel } from './text';

/** Menu row for choosing a runner. The runner on the track shows the preview. */
export class SkinPicker extends Phaser.GameObjects.Container {
  private readonly title: Phaser.GameObjects.Text;
  private readonly status: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);
    this.title = createLabel(scene, 0, -9, '', { size: 18, weight: 700, spacing: 3 });
    this.status = createLabel(scene, 0, 12, '', { size: 13, spacing: 1 });
    const button = (x: number, label: string, direction: 1 | -1): Button =>
      new Button(scene, x, 0, { width: 48, height: 44, label, onPress: () => skins.browse(direction) });
    this.add([this.title, this.status, button(-124, '<', -1), button(124, '>', 1)]);
    this.once(Phaser.GameObjects.Events.DESTROY, skins.onChange(() => this.refresh()));
    this.refresh();
    scene.add.existing(this);
  }

  private refresh(): void {
    const skin = skins.current;
    const unlocked = skins.isUnlocked(skin);
    this.title.setText(skin.name).setColor(skin.colors.near);
    this.status
      .setText(unlocked ? `${skins.totalCells} CELLS COLLECTED` : `LOCKED  ${skins.totalCells} / ${skin.cells} CELLS`)
      .setColor(unlocked ? COLORS.text : COLORS.gold);
  }
}
