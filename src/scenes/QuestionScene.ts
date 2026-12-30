import * as Phaser from 'phaser';
import { COLORS } from '../config/theme';
import { GameState } from '../core/gameState';
import { audio, study } from '../core/services';
import type { QuestionResult } from '../systems/StudySession';
import { Button } from '../ui/Button';
import { createLabel } from '../ui/text';
import { OverlayScene } from './OverlayScene';
import { SCENES } from './sceneKeys';

/** What the game scene passes in, so that this overlay does not need to know about it. */
export interface QuestionSceneData {
  readonly onContinue: () => void;
}

/** Shown while the host page asks a question, then counts down to the restart. */
export class QuestionScene extends OverlayScene {
  private message!: Phaser.GameObjects.Text;
  private count!: Phaser.GameObjects.Text;
  private continueButton!: Button;
  private shownBeat = 0;

  constructor() {
    super(SCENES.question, GameState.Question, 0.6);
  }

  protected build(): void {
    this.shownBeat = 0;
    const { onContinue } = this.sys.settings.data as QuestionSceneData;
    this.message = createLabel(this, 0, -60, 'ANSWER TO CONTINUE', { size: 24, weight: 700, spacing: 3 });
    this.count = createLabel(this, 0, 20, '', { size: 96, weight: 700, color: COLORS.cyan });
    this.continueButton = new Button(this, 0, 30, {
      width: 240,
      height: 58,
      label: 'CONTINUE',
      primary: true,
      onPress: onContinue,
    });
    this.continueButton.setVisible(false);
    this.content.add([this.message, this.count, this.continueButton]);
  }

  override update(): void {
    if (!study) return;
    const { lastResult, beatsLeft, isStuck } = study;
    this.continueButton.setVisible(isStuck);
    if (lastResult) this.message.setText(messageFor(lastResult));
    // Keeps showing 1 while the overlay fades out.
    if (beatsLeft === 0 || beatsLeft === this.shownBeat) return;
    this.shownBeat = beatsLeft;
    this.tweens.killTweensOf(this.count);
    this.count.setText(String(beatsLeft)).setScale(1.7);
    this.tweens.add({ targets: this.count, scale: 1, duration: 260, ease: 'Back.easeOut' });
    audio.playClick();
  }
}

function messageFor({ reason, outcome }: QuestionResult): string {
  if (outcome === 'correct') return reason === 'zone' ? 'CORRECT!' : 'CORRECT! BACK IN THE RUN';
  return outcome === 'wrong' ? 'KEEP GOING' : 'GET READY';
}
