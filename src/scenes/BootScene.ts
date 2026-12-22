import Phaser from 'phaser';
import { createFonts } from '../art/font';
import { pixelTexture } from '../art/landscape';
import { trackViewport } from '../services/screen';

/** Prepara o que as outras cenas compartilham e abre o menu. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    createFonts(this);
    pixelTexture(this);
    trackViewport(this.game);
    this.scene.launch('background');
    this.scene.start('menu');
  }
}
