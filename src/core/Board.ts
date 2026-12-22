import type { Cell, PieceType } from './pieces';

export const COLS = 10;
export const VISIBLE_ROWS = 20;
/** Linhas acima da área visível, onde as peças nascem. */
export const HIDDEN_ROWS = 4;
export const ROWS = VISIBLE_ROWS + HIDDEN_ROWS;

export type Row = (PieceType | null)[];

const emptyRow = (): Row => Array<PieceType | null>(COLS).fill(null);

/** Grade de peças já fixadas. A linha 0 é a mais alta, ainda escondida. */
export class Board {
  private rows: Row[] = Array.from({ length: ROWS }, emptyRow);

  get(x: number, y: number): PieceType | null {
    return this.rows[y]?.[x] ?? null;
  }

  set(x: number, y: number, value: PieceType | null): void {
    const row = this.rows[y];
    if (row && x >= 0 && x < COLS) row[x] = value;
  }

  /** Paredes e chão contam como ocupados. Acima do topo é livre. */
  isBlocked(x: number, y: number): boolean {
    return x < 0 || x >= COLS || y >= ROWS || this.get(x, y) !== null;
  }

  fits(cells: readonly Cell[], x: number, y: number): boolean {
    return cells.every((cell) => !this.isBlocked(x + cell.x, y + cell.y));
  }

  place(cells: readonly Cell[], x: number, y: number, type: PieceType): void {
    for (const cell of cells) this.set(x + cell.x, y + cell.y, type);
  }

  /** Índices das linhas completas, de cima para baixo. */
  fullRows(): number[] {
    return this.rows.flatMap((row, y) => (row.every((cell) => cell !== null) ? [y] : []));
  }

  /** Remove as linhas indicadas e faz descer o que estava acima. */
  removeRows(indices: readonly number[]): void {
    const kept = this.rows.filter((_, y) => !indices.includes(y));
    const missing = ROWS - kept.length;
    this.rows = [...Array.from({ length: missing }, emptyRow), ...kept];
  }
}
