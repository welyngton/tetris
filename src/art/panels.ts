import type Phaser from 'phaser';
import { UI } from './palette';
import { drawTexture, px, type Ctx } from './texture';

/** Retângulo com os cantos recortados em degrau. */
function cutRect(ctx: Ctx, color: string, x: number, y: number, w: number, h: number): void {
  px(ctx, color, x + 2, y, w - 4, h);
  px(ctx, color, x + 1, y + 1, w - 2, h - 2);
  px(ctx, color, x, y + 2, w, h - 4);
}

export function panelTexture(scene: Phaser.Scene, width: number, height: number): string {
  return drawTexture(scene, `panel-${width}x${height}`, width, height, (ctx) => {
    cutRect(ctx, UI.ink, 0, 0, width, height);
    cutRect(ctx, UI.panelEdge, 1, 1, width - 2, height - 2);
    px(ctx, UI.panelLight, 3, 1, width - 6, 1);
    cutRect(ctx, UI.panel, 2, 2, width - 4, height - 4);
  });
}

export function buttonTexture(
  scene: Phaser.Scene,
  width: number,
  height: number,
  pressed: boolean,
): string {
  const key = `button-${width}x${height}-${pressed ? 'down' : 'up'}`;
  return drawTexture(scene, key, width, height, (ctx) => {
    const lift = pressed ? 0 : 2;
    cutRect(ctx, UI.ink, 0, 2 - lift, width, height - 2 + lift);
    cutRect(ctx, UI.buttonShade, 1, 3 - lift, width - 2, height - 4 + lift);
    cutRect(ctx, UI.button, 1, 3 - lift, width - 2, height - 6 + (pressed ? 2 : lift));
    px(ctx, UI.buttonLight, 3, 3 - lift, width - 6, 1);
  });
}

/** Espessura da moldura em volta do tabuleiro. */
export const FRAME = 4;

/** Tabuleiro vazio: moldura e grade em xadrez discreto. */
export function boardTexture(scene: Phaser.Scene, cols: number, rows: number, cell: number): string {
  const width = cols * cell;
  const height = rows * cell;
  const outerW = width + FRAME * 2;
  const outerH = height + FRAME * 2;
  return drawTexture(scene, `board-${cell}`, outerW, outerH, (ctx) => {
    cutRect(ctx, UI.ink, 0, 0, outerW, outerH);
    cutRect(ctx, UI.panelEdge, 1, 1, outerW - 2, outerH - 2);
    px(ctx, UI.panelLight, 3, 1, outerW - 6, 1);
    px(ctx, UI.panelLight, 1, 3, 1, outerH - 6);
    px(ctx, UI.ink, FRAME - 1, FRAME - 1, width + 2, height + 2);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const color = (x + y) % 2 ? UI.boardLight : UI.boardDark;
        px(ctx, color, FRAME + x * cell, FRAME + y * cell, cell, cell);
      }
    }
  });
}
