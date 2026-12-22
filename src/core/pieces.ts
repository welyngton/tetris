/**
 * Formatos e rotações das sete peças, segundo o Super Rotation System (SRS).
 * Coordenadas: x cresce para a direita, y cresce para baixo.
 */
export const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'] as const;
export type PieceType = (typeof PIECE_TYPES)[number];

/** 0 = nascimento, 1 = direita, 2 = invertida, 3 = esquerda. */
export type Rotation = 0 | 1 | 2 | 3;
export type RotationDirection = 1 | -1;

export interface Cell {
  readonly x: number;
  readonly y: number;
}

/** Desenho de cada peça na rotação 0. A matriz é sempre quadrada. */
const SHAPES: Record<PieceType, readonly string[]> = {
  I: ['....', '####', '....', '....'],
  O: ['##', '##'],
  T: ['.#.', '###', '...'],
  S: ['.##', '##.', '...'],
  Z: ['##.', '.##', '...'],
  J: ['#..', '###', '...'],
  L: ['..#', '###', '...'],
};

function toCells(shape: readonly string[]): Cell[] {
  return shape.flatMap((row, y) => [...row].flatMap((char, x) => (char === '#' ? [{ x, y }] : [])));
}

function rotateClockwise(cells: readonly Cell[], size: number): Cell[] {
  return cells.map(({ x, y }) => ({ x: size - 1 - y, y: x }));
}

/** Células ocupadas por cada peça em cada uma das quatro rotações. */
const CELLS = Object.fromEntries(
  PIECE_TYPES.map((type) => {
    const size = SHAPES[type].length;
    const rotations: Cell[][] = [toCells(SHAPES[type])];
    for (let i = 1; i < 4; i++) rotations.push(rotateClockwise(rotations[i - 1]!, size));
    return [type, rotations];
  }),
) as unknown as Record<PieceType, readonly (readonly Cell[])[]>;

export function cellsOf(type: PieceType, rotation: Rotation): readonly Cell[] {
  return CELLS[type][rotation]!;
}

/** Largura da matriz da peça, usada para centralizá-la ao nascer. */
export function boxSize(type: PieceType): number {
  return SHAPES[type].length;
}

export function rotated(from: Rotation, direction: RotationDirection): Rotation {
  return ((from + direction + 4) % 4) as Rotation;
}

type Offsets = readonly (readonly [number, number])[];

// Tabelas publicadas do SRS, com y para CIMA. A conversão é feita em kicksFor().
const KICKS_JLSTZ: Record<string, Offsets> = {
  '01': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '10': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '12': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '21': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '23': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '32': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '30': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '03': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

const KICKS_I: Record<string, Offsets> = {
  '01': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '10': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '12': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '21': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '23': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '32': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '30': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '03': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

/** Deslocamentos a tentar, em ordem, quando a rotação esbarra em algo ("wall kicks"). */
export function kicksFor(type: PieceType, from: Rotation, to: Rotation): Cell[] {
  if (type === 'O') return [{ x: 0, y: 0 }];
  const table = type === 'I' ? KICKS_I : KICKS_JLSTZ;
  return table[`${from}${to}`]!.map(([x, y]) => ({ x, y: 0 - y }));
}
