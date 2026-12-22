import { COLS, ROWS } from '../src/core/Board';
import type { PieceType } from '../src/core/pieces';
import { TetrisEngine } from '../src/core/TetrisEngine';

/** Gerador pseudoaleatório com semente, para partidas repetíveis. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** Cria um jogo cuja peça atual é a pedida. */
export function engineWith(type: PieceType, startLevel = 1): TetrisEngine {
  for (let seed = 1; seed < 500; seed++) {
    const engine = new TetrisEngine({ startLevel, random: seeded(seed) });
    if (engine.active?.type === type) return engine;
  }
  throw new Error(`Nenhuma semente começa com ${type}`);
}

/** Preenche o fundo do tabuleiro com um desenho: '#' ocupado, '.' livre. */
export function fillBottom(engine: TetrisEngine, drawing: readonly string[]): void {
  drawing.forEach((line, i) => {
    if (line.length !== COLS) throw new Error('Cada linha precisa de 10 colunas');
    const y = ROWS - drawing.length + i;
    [...line].forEach((char, x) => engine.board.set(x, y, char === '#' ? 'J' : null));
  });
}
