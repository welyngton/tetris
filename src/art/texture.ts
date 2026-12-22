import type Phaser from 'phaser';

export type Ctx = CanvasRenderingContext2D;

/**
 * Desenha uma textura uma única vez por chave.
 * Toda a arte do jogo nasce aqui, em código: não há arquivos de imagem.
 */
export function drawTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): string {
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, width, height)!;
  draw(texture.getContext());
  texture.refresh();
  return key;
}

export function px(ctx: Ctx, color: string, x: number, y: number, width = 1, height = 1): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

/** Pinta um desenho feito de texto: cada caractere em `colors` vira um pixel. */
export function drawBitmap(
  ctx: Ctx,
  rows: readonly string[],
  colors: Readonly<Record<string, string>>,
  x = 0,
  y = 0,
): void {
  rows.forEach((row, dy) =>
    [...row].forEach((char, dx) => {
      const color = colors[char];
      if (color) px(ctx, color, x + dx, y + dy);
    }),
  );
}
