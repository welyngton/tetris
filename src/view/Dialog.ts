import Phaser from 'phaser';
import { UI } from '../art/palette';
import { panelTexture } from '../art/panels';
import { musicToggle, soundToggle } from './audioToggles';
import { Button } from './Button';
import { PixelText, textHeight, textWidth } from './PixelText';

export interface DialogOptions {
  title: string;
  lines?: readonly { text: string; color?: number }[];
  buttons: readonly { label: string; onClick: () => void }[];
  /** Inclui os botões de efeitos sonoros e de música. */
  audioToggles?: boolean;
  /** Multiplicador da interface (ver GameLayout.ui). */
  ui: number;
}

/** Janela central que escurece e bloqueia o que está atrás. */
export class Dialog extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, { title, lines = [], buttons, audioToggles = false, ui }: DialogOptions) {
    super(scene, 0, 0);
    const { width: screenWidth, height: screenHeight } = scene.scale;
    const padding = 12 * ui;
    const buttonHeight = 24 * ui;
    const buttonStep = buttonHeight + 5 * ui;
    const lineStep = 13 * ui;
    const titleScale = ui * 2;

    const width = Math.min(
      screenWidth - 8,
      Math.max(120 * ui, textWidth(title, titleScale) + padding * 2),
    );
    const linesHeight = lines.length ? lines.length * lineStep + 6 * ui : 0;
    const rows = buttons.length + (audioToggles ? 1 : 0);
    const height =
      padding * 2 + textHeight(titleScale) + 12 * ui + linesHeight + rows * buttonStep - 5 * ui;
    const left = Math.floor((screenWidth - width) / 2);
    const top = Math.floor((screenHeight - height) / 2);
    const center = left + Math.floor(width / 2);

    const shade = scene.add
      .image(0, 0, 'pixel')
      .setOrigin(0)
      .setDisplaySize(screenWidth, screenHeight)
      .setTint(0x0b0e20)
      .setAlpha(0.6)
      .setInteractive();
    const panel = scene.add.image(left, top, panelTexture(scene, width, height)).setOrigin(0);
    this.add([shade, panel]);

    let y = top + padding + ui;
    this.add(new PixelText(scene, center, y, title, { scale: titleScale, color: UI.accent, align: 'center' }));
    y += textHeight(titleScale) + 12 * ui;
    for (const { text, color } of lines) {
      this.add(new PixelText(scene, center, y, text, { scale: ui, color, align: 'center' }));
      y += lineStep;
    }
    if (lines.length) y += 6 * ui;
    for (const { label, onClick } of buttons) {
      const rect = { x: left + padding, y, width: width - padding * 2, height: buttonHeight };
      this.add(new Button(scene, rect, { label, scale: ui, onClick }));
      y += buttonStep;
    }
    if (audioToggles) {
      const half = Math.floor((width - padding * 2 - 5 * ui) / 2);
      const rect = { x: left + padding, y, width: half, height: buttonHeight };
      this.add([
        soundToggle(scene, rect, ui),
        musicToggle(scene, { ...rect, x: left + width - padding - half }, ui),
      ]);
    }
    scene.add.existing(this);
  }
}
