import * as Phaser from 'phaser';
import { COLORS } from '../config/theme';
import { GameState } from '../core/gameState';
import { gameState, scores, viewport } from '../core/services';
import { TEXTURE_SCALE } from '../graphics/bake';
import { LOGO_SIZE } from '../graphics/logoArt';
import { TEXTURES } from '../graphics/textures';
import { Button } from '../ui/Button';
import { ICON_BUTTON_SIZE, SoundButton } from '../ui/IconButtons';
import { SkinPicker } from '../ui/SkinPicker';
import { createLabel } from '../ui/text';
import { OverlayScene } from './OverlayScene';
import { SCENES } from './sceneKeys';

export class MenuScene extends OverlayScene {
  private logo!: Phaser.GameObjects.Image;
  private soundButton!: SoundButton;
  private picker!: SkinPicker;
  private controls!: Phaser.GameObjects.Text;

  constructor() {
    super(SCENES.menu, GameState.Menu, 0.25);
  }

  protected build(): void {
    this.logo = this.add.image(0, -96, TEXTURES.logo);
    const tagline = createLabel(this, 0, -22, 'RUN. JUMP. SURVIVE.', { size: 18, color: COLORS.text, spacing: 6 });
    const play = new Button(this, 0, 48, {
      width: 220,
      height: 60,
      label: 'PLAY',
      primary: true,
      onPress: () => gameState.transition(GameState.Playing),
    });
    const best = createLabel(this, 0, 108, `BEST SCORE  ${scores.best}`, { size: 17, weight: 700, spacing: 2 });
    this.soundButton = new SoundButton(this);
    this.picker = new SkinPicker(this);
    this.controls = createLabel(this, 0, 0, '', { size: 15, color: COLORS.text, spacing: 0.5 });
    this.controls.setAlign('center').setLineSpacing(6);
    this.content.add([this.logo, tagline, play, best, this.soundButton, this.picker, this.controls]);
  }

  protected override layout(): void {
    const { width, height, groundY, uiScale } = viewport;
    const centreY = groundY * 0.5;
    this.content.setPosition(width / 2, centreY).setScale(uiScale);

    const available = (width / uiScale) * 0.94;
    this.logo.setScale(Math.min(1.1, available / LOGO_SIZE.width) / TEXTURE_SCALE);

    // The remaining items are pinned to the screen, so convert to content space.
    const corner = 20 / uiScale + ICON_BUTTON_SIZE / 2;
    this.soundButton.setPosition(width / 2 / uiScale - corner, -centreY / uiScale + corner);
    this.controls.setText(
      this.sys.game.device.input.touch
        ? 'RIGHT SIDE  Jump       LEFT SIDE  Slide'
        : 'JUMP  Space / Up / W      SLIDE  Down / S      PAUSE  Esc      SOUND  M',
    );
    const floor = Math.min(height - groundY, 200);
    this.picker.setY((groundY + floor * 0.36 - centreY) / uiScale);
    this.controls.setY((groundY + floor * 0.8 - centreY) / uiScale);
  }
}
