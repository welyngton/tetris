import { COLS, VISIBLE_ROWS } from '../core/Board';
import type { Viewport } from './viewport';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GameLayout {
  /**
   * `stack`: informações numa faixa sobre o tabuleiro (celular em pé).
   * `side`: painéis dos dois lados (PC, tablet, celular deitado).
   */
  mode: 'stack' | 'side';
  /** Multiplicador do texto e dos painéis: 2 quando o pixel de arte é muito pequeno. */
  ui: number;
  cell: number;
  board: Rect;
  /** `stack`: a faixa inteira. `side`: coluna à esquerda do tabuleiro. */
  leftPanel: Rect;
  /** Só em `side`: coluna à direita do tabuleiro. */
  rightPanel: Rect;
  /** Botões de toque, na ordem de TOUCH_ACTIONS. Vazio sem toque. */
  buttons: Rect[];
}

export const MARGIN = 6;
const MIN_CELL = 6;
const MAX_CELL = 24;
const BUTTON_GAP = 4;
/** Tamanho dos botões em pixels CSS: confortável para o polegar. */
const BUTTON_CSS = { ideal: 62, tablet: 76 };
const HEADER_HEIGHT = 48;
const PANEL_WIDTH = 62;

/** Abaixo disto (pixels CSS por pixel de arte) o texto de 7 px fica ilegível. */
const MIN_TEXT_ZOOM = 1.3;

export function uiScale(viewport: Viewport): number {
  return viewport.zoom < MIN_TEXT_ZOOM ? 2 : 1;
}

/** Calcula onde fica cada parte da tela de jogo. Função pura, testável sem navegador. */
export function computeLayout(viewport: Viewport): GameLayout {
  const { width, height, zoom, insets, touch } = viewport;
  const ui = uiScale(viewport);
  const area: Rect = {
    x: insets.left + MARGIN,
    y: insets.top + MARGIN,
    width: width - insets.left - insets.right - MARGIN * 2,
    height: height - insets.top - insets.bottom - MARGIN * 2,
  };
  const portrait = height >= width;

  const idealCss = Math.min(width, height) * zoom >= 600 ? BUTTON_CSS.tablet : BUTTON_CSS.ideal;
  const fitting = Math.floor((area.width - BUTTON_GAP * 5) / 6);
  const button = touch ? Math.min(Math.round(idealCss / zoom), fitting) : 0;
  // Em pé, os botões ocupam uma faixa embaixo. Deitado, ficam nos cantos, ao lado do tabuleiro.
  const footer = touch && portrait ? button + MARGIN * 2 : 0;

  const panel = PANEL_WIDTH * ui;
  const header = HEADER_HEIGHT * ui;
  const cellFor = (w: number, h: number) =>
    Math.floor(Math.min(w / COLS, h / VISIBLE_ROWS, MAX_CELL));
  const sideCell = cellFor(area.width - 2 * (panel + MARGIN), area.height - footer);
  const stackCell = cellFor(area.width, area.height - footer - header - MARGIN);
  const mode = sideCell >= stackCell ? 'side' : 'stack';
  const cell = Math.max(MIN_CELL, mode === 'side' ? sideCell : stackCell);

  const boardWidth = cell * COLS;
  const boardHeight = cell * VISIBLE_ROWS;
  const used = boardHeight + footer + (mode === 'stack' ? header + MARGIN : 0);
  const top = area.y + Math.max(0, Math.floor((area.height - used) / 2));
  const board: Rect = {
    x: area.x + Math.floor((area.width - boardWidth) / 2),
    y: mode === 'stack' ? top + header + MARGIN : top,
    width: boardWidth,
    height: boardHeight,
  };

  const leftPanel: Rect =
    mode === 'stack'
      ? { x: area.x, y: top, width: area.width, height: header }
      : { x: board.x - MARGIN - panel, y: board.y, width: panel, height: boardHeight };
  const rightPanel: Rect = {
    x: board.x + boardWidth + MARGIN,
    y: board.y,
    width: panel,
    height: boardHeight,
  };

  return {
    mode,
    ui,
    cell,
    board,
    leftPanel,
    rightPanel,
    buttons: touch ? placeButtons(area, button) : [],
  };
}

/** Três botões em cada canto inferior: um grupo para cada polegar. */
function placeButtons(area: Rect, size: number): Rect[] {
  const y = area.y + area.height - size;
  const step = size + BUTTON_GAP;
  const right = area.x + area.width - size;
  return [0, 1, 2]
    .map((i) => area.x + i * step)
    .concat([2, 1, 0].map((i) => right - i * step))
    .map((x) => ({ x, y, width: size, height: size }));
}
