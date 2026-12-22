/** Regras de pontuação, nível e velocidade. Funções puras. */

export const LINES_PER_LEVEL = 10;
/** A partir daqui a gravidade para de acelerar. */
const MAX_SPEED_LEVEL = 20;

const LINE_POINTS = [0, 100, 300, 500, 800] as const;
const T_SPIN_POINTS = [400, 800, 1200, 1600] as const;
const COMBO_POINTS = 50;
const BACK_TO_BACK_BONUS = 1.5;

export const SOFT_DROP_POINTS = 1;
export const HARD_DROP_POINTS = 2;

export interface ClearInfo {
  readonly lines: number;
  readonly tSpin: boolean;
  readonly level: number;
  /** 0 na primeira jogada que limpa linhas, 1 na segunda seguida, e assim por diante. */
  readonly combo: number;
  /** A limpeza difícil anterior também foi seguida desta? */
  readonly backToBack: boolean;
}

/** Limpezas "difíceis" (quatro linhas ou T-spin) mantêm o bônus back-to-back. */
export function isDifficult(lines: number, tSpin: boolean): boolean {
  return lines === 4 || (tSpin && lines > 0);
}

export function clearPoints({ lines, tSpin, level, combo, backToBack }: ClearInfo): number {
  const base = (tSpin ? T_SPIN_POINTS[Math.min(lines, 3)]! : LINE_POINTS[lines]!) * level;
  const bonus = backToBack && isDifficult(lines, tSpin) ? BACK_TO_BACK_BONUS : 1;
  const comboPoints = lines > 0 ? COMBO_POINTS * combo * level : 0;
  return base * bonus + comboPoints;
}

export function levelFor(startLevel: number, lines: number): number {
  return startLevel + Math.floor(lines / LINES_PER_LEVEL);
}

/** Milissegundos para a peça descer uma linha, pela curva usada nos Tetris modernos. */
export function gravityInterval(level: number): number {
  const n = Math.min(level, MAX_SPEED_LEVEL) - 1;
  return (0.8 - n * 0.007) ** n * 1000;
}
