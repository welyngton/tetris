import Phaser from 'phaser';
import { FONT, FONT_OUTLINED, FONT_TOP, GLYPH_HEIGHT, GLYPH_WIDTH } from '../art/font';
import { UI } from '../art/palette';

export interface TextStyle {
  scale?: number;
  color?: number;
  align?: 'left' | 'center' | 'right';
  outlined?: boolean;
}

const LETTER_SPACING = 1;

export function textWidth(text: string, scale = 1): number {
  return (text.length * (GLYPH_WIDTH + LETTER_SPACING) - LETTER_SPACING) * scale;
}

export const textHeight = (scale = 1) => GLYPH_HEIGHT * scale;

/**
 * Texto na fonte do jogo, sempre alinhado a pixels inteiros.
 * `x` é a borda ou o centro, conforme o alinhamento; `y` é o topo das maiúsculas.
 */
export class PixelText extends Phaser.GameObjects.BitmapText {
  private readonly anchorX: number;
  private readonly fontScale: number;
  private readonly textAlign: 'left' | 'center' | 'right';

  constructor(scene: Phaser.Scene, x: number, y: number, text: string | number, style: TextStyle = {}) {
    const { scale = 1, color = UI.text, align = 'left', outlined = false } = style;
    super(scene, x, y - FONT_TOP * scale, outlined ? FONT_OUTLINED : FONT, '', (GLYPH_WIDTH + 2) * scale);
    this.anchorX = x;
    this.fontScale = scale;
    this.textAlign = align;
    this.setOrigin(0);
    // A textura tem uma coluna de folga de cada lado; sobrepô-las deixa 1 px entre letras.
    this.setLetterSpacing(-1);
    this.setTint(color);
    this.write(text);
    scene.add.existing(this);
  }

  write(value: string | number): this {
    const text = String(value).toLocaleUpperCase('pt-BR');
    if (text === this.text) return this;
    const width = textWidth(text, this.fontScale);
    const shift = { left: 0, center: Math.floor(width / 2), right: width }[this.textAlign];
    this.x = Math.round(this.anchorX) - shift - this.fontScale;
    return this.setText(text);
  }
}
