import type Phaser from 'phaser';
import { computeViewport, type Insets, type Viewport } from '../layout/viewport';

/** Lê as áreas seguras (entalhe, barra de gestos) publicadas pelo CSS em index.html. */
function readInsets(): Insets {
  const style = getComputedStyle(document.documentElement);
  const read = (side: string) => parseFloat(style.getPropertyValue(`padding-${side}`)) || 0;
  return { top: read('top'), right: read('right'), bottom: read('bottom'), left: read('left') };
}

export function readViewport(): Viewport {
  return computeViewport({
    cssWidth: window.innerWidth,
    cssHeight: window.innerHeight,
    pixelRatio: window.devicePixelRatio || 1,
    insets: readInsets(),
    touch: window.matchMedia('(any-pointer: coarse)').matches,
  });
}

/** Evento global emitido depois que o jogo muda de tamanho. */
export const VIEWPORT_CHANGED = 'viewport-changed';
const VIEWPORT = 'viewport';

export function currentViewport(game: Phaser.Game): Viewport {
  return game.registry.get(VIEWPORT) as Viewport;
}

function applyViewport(game: Phaser.Game): void {
  const viewport = readViewport();
  game.registry.set(VIEWPORT, viewport);
  game.scale.setZoom(viewport.zoom);
  game.scale.resize(viewport.width, viewport.height);
  // O Phaser não atualiza o estilo quando a ampliação volta a ser 1.
  game.canvas.style.width = `${viewport.width * viewport.zoom}px`;
  game.canvas.style.height = `${viewport.height * viewport.zoom}px`;
  game.scale.refresh();
  game.events.emit(VIEWPORT_CHANGED);
}

/** Mantém o jogo do tamanho da janela, inclusive ao girar o aparelho. */
export function trackViewport(game: Phaser.Game): void {
  applyViewport(game);
  let pending = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(pending);
    pending = window.setTimeout(() => applyViewport(game), 120);
  });
}
