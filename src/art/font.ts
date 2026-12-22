import Phaser from 'phaser';
import { drawTexture, px } from './texture';

/** Fonte própria de 5x7 pixels, com acentos do português. */
export const FONT = 'pixel-font';
/** Mesma fonte com contorno escuro, para textos soltos sobre o jogo. */
export const FONT_OUTLINED = 'pixel-font-outlined';

export const GLYPH_WIDTH = 5;
export const GLYPH_HEIGHT = 7;

/** Sete linhas por letra; cada número hexadecimal é uma linha de 5 bits. */
const GLYPHS: Record<string, string> = {
  A: '0E 11 11 1F 11 11 11', B: '1E 11 11 1E 11 11 1E', C: '0E 11 10 10 10 11 0E',
  D: '1E 11 11 11 11 11 1E', E: '1F 10 10 1E 10 10 1F', F: '1F 10 10 1E 10 10 10',
  G: '0E 11 10 17 11 11 0F', H: '11 11 11 1F 11 11 11', I: '0E 04 04 04 04 04 0E',
  J: '07 02 02 02 02 12 0C', K: '11 12 14 18 14 12 11', L: '10 10 10 10 10 10 1F',
  M: '11 1B 15 15 11 11 11', N: '11 19 19 15 13 13 11', O: '0E 11 11 11 11 11 0E',
  P: '1E 11 11 1E 10 10 10', Q: '0E 11 11 11 15 12 0D', R: '1E 11 11 1E 14 12 11',
  S: '0F 10 10 0E 01 01 1E', T: '1F 04 04 04 04 04 04', U: '11 11 11 11 11 11 0E',
  V: '11 11 11 11 11 0A 04', W: '11 11 11 15 15 1B 11', X: '11 11 0A 04 0A 11 11',
  Y: '11 11 0A 04 04 04 04', Z: '1F 01 02 04 08 10 1F',
  '0': '0E 11 13 15 19 11 0E', '1': '04 0C 04 04 04 04 0E', '2': '0E 11 01 06 08 10 1F',
  '3': '1E 01 01 0E 01 01 1E', '4': '02 06 0A 12 1F 02 02', '5': '1F 10 1E 01 01 11 0E',
  '6': '06 08 10 1E 11 11 0E', '7': '1F 01 02 04 08 08 08', '8': '0E 11 11 0E 11 11 0E',
  '9': '0E 11 11 0F 01 02 0C',
  '.': '00 00 00 00 00 0C 0C', ',': '00 00 00 00 0C 04 08', '!': '04 04 04 04 04 00 04',
  '?': '0E 11 01 02 04 00 04', '-': '00 00 00 1F 00 00 00', '+': '00 04 04 1F 04 04 00',
  ':': '00 0C 0C 00 0C 0C 00', '/': '01 01 02 04 08 10 10', '×': '00 11 0A 04 0A 11 00',
};

/** Letras acentuadas: base + acento desenhado nas duas linhas acima (ou cedilha abaixo). */
const ACCENTS: Record<string, readonly [base: string, accent: string]> = {
  Á: ['A', '02 04'], À: ['A', '08 04'], Â: ['A', '04 0A'], Ã: ['A', '0D 12'],
  É: ['E', '02 04'], Ê: ['E', '04 0A'], Í: ['I', '02 04'], Ó: ['O', '02 04'],
  Ô: ['O', '04 0A'], Õ: ['O', '0D 12'], Ú: ['U', '02 04'], Ç: ['C', 'cedilla'],
};

const CHARS = [...Object.keys(GLYPHS), ...Object.keys(ACCENTS), ' '].join('');
/** Linhas reservadas para acento acima da letra, e para a cedilha abaixo. */
const ASCENT = 3;
const DESCENT = 2;
const CHARS_PER_ROW = 16;

const bits = (hex: string) => hex.split(' ').map((row) => parseInt(row, 16));

/** Pixels acesos de um caractere, relativos ao canto da letra base. */
function pixelsOf(char: string): [x: number, y: number][] {
  const [base, accent] = ACCENTS[char] ?? [char, ''];
  const pixels: [number, number][] = [];
  const add = (rows: number[], top: number) =>
    rows.forEach((row, y) => {
      for (let x = 0; x < GLYPH_WIDTH; x++) if (row & (0x10 >> x)) pixels.push([x, top + y]);
    });
  add(bits(GLYPHS[base] ?? ''), 0);
  if (accent === 'cedilla') add(bits('04 08'), GLYPH_HEIGHT);
  else if (accent) add(bits(accent), -ASCENT);
  return pixels;
}

/** Distância do topo da textura do caractere ao topo da letra. */
export const FONT_TOP = ASCENT + 1;

export function createFonts(scene: Phaser.Scene): void {
  // Uma coluna de folga de cada lado: vira espaço entre letras ou contorno.
  const width = GLYPH_WIDTH + 2;
  const height = FONT_TOP + GLYPH_HEIGHT + DESCENT + 1;
  const rows = Math.ceil(CHARS.length / CHARS_PER_ROW);

  for (const key of [FONT, FONT_OUTLINED]) {
    drawTexture(scene, key, width * CHARS_PER_ROW, height * rows, (ctx) => {
      [...CHARS].forEach((char, i) => {
        const left = (i % CHARS_PER_ROW) * width + 1;
        const top = Math.floor(i / CHARS_PER_ROW) * height + FONT_TOP;
        const pixels = pixelsOf(char);
        if (key === FONT_OUTLINED) {
          pixels.forEach(([x, y]) => px(ctx, '#0b0e20', left + x - 1, top + y - 1, 3, 3));
        }
        pixels.forEach(([x, y]) => px(ctx, '#ffffff', left + x, top + y));
      });
    });
    const config = {
      image: key,
      width,
      height,
      chars: CHARS,
      charsPerRow: CHARS_PER_ROW,
      'offset.x': 0,
      'offset.y': 0,
      'spacing.x': 0,
      'spacing.y': 0,
      lineSpacing: 0,
    };
    scene.cache.bitmapFont.add(key, Phaser.GameObjects.RetroFont.Parse(scene, config));
  }
}
