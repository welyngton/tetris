import type Phaser from 'phaser';
import type { PieceType } from '../core/pieces';
import { PIECE_RAMPS } from './palette';
import { drawTexture, px } from './texture';

/** Bloco lapidado: contorno, chanfro iluminado de cima à esquerda e face com brilho. */
export function blockTexture(scene: Phaser.Scene, type: PieceType, size: number): string {
  const ramp = PIECE_RAMPS[type];
  return drawTexture(scene, `block-${type}-${size}`, size, size, (ctx) => {
    const bevel = size >= 14 ? 2 : 1;
    const inner = size - 2;

    px(ctx, ramp.edge, 0, 0, size, size);
    px(ctx, ramp.base, 1, 1, inner, inner);
    // Chanfro: luz em cima e à esquerda, sombra embaixo e à direita.
    px(ctx, ramp.light, 1, 1, inner, bevel);
    px(ctx, ramp.light, 1, 1, bevel, inner);
    for (let i = 0; i < bevel; i++) {
      px(ctx, ramp.shade, 1 + i, size - 2 - i, inner - i, 1);
      px(ctx, ramp.shade, size - 2 - i, 1 + i, 1, inner - i);
    }
    if (size < 9) return;

    // Metade inferior da face um tom abaixo, com transição pontilhada.
    const face = 1 + bevel;
    const faceSize = inner - bevel * 2;
    const middle = face + Math.floor(faceSize / 2);
    ctx.globalAlpha = 0.4;
    px(ctx, ramp.shade, face, middle + 1, faceSize, face + faceSize - middle - 1);
    for (let x = face; x < face + faceSize; x += 2) px(ctx, ramp.shade, x, middle);
    ctx.globalAlpha = 1;

    // Reflexo no canto.
    const glint = size >= 14 ? 3 : 2;
    px(ctx, ramp.glint, 1, 1, glint + 1, 1);
    px(ctx, ramp.glint, 1, 1, 1, glint + 1);
    px(ctx, ramp.glint, face + 1, face + 1, glint - 1, 1);
    px(ctx, ramp.glint, face + 1, face + 1, 1, glint - 1);
  });
}

/** Sombra da peça no lugar onde ela vai pousar. */
export function ghostTexture(scene: Phaser.Scene, type: PieceType, size: number): string {
  const ramp = PIECE_RAMPS[type];
  return drawTexture(scene, `ghost-${type}-${size}`, size, size, (ctx) => {
    ctx.globalAlpha = 0.16;
    px(ctx, ramp.base, 1, 1, size - 2, size - 2);
    ctx.globalAlpha = 0.85;
    const corner = Math.max(2, Math.floor(size / 3));
    for (const y of [1, size - 2]) {
      px(ctx, ramp.light, 1, y, corner, 1);
      px(ctx, ramp.light, size - 1 - corner, y, corner, 1);
    }
    for (const x of [1, size - 2]) {
      px(ctx, ramp.light, x, 2, 1, corner - 1);
      px(ctx, ramp.light, x, size - 1 - corner, 1, corner - 1);
    }
  });
}
