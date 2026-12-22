import { Bag, type Random } from './Bag';
import { Board, COLS, HIDDEN_ROWS } from './Board';
import { Emitter } from './events';
import {
  boxSize,
  cellsOf,
  kicksFor,
  rotated,
  type Cell,
  type PieceType,
  type Rotation,
  type RotationDirection,
} from './pieces';
import {
  clearPoints,
  gravityInterval,
  HARD_DROP_POINTS,
  isDifficult,
  levelFor,
  SOFT_DROP_POINTS,
} from './scoring';

/** Tempo que a peça pode ficar apoiada antes de fixar. */
export const LOCK_DELAY = 500;
/** Quantas vezes mover ou girar reinicia esse tempo, para não ser infinito. */
export const MAX_LOCK_RESETS = 15;
/** Duração da pausa em que as linhas completas piscam. */
export const CLEAR_DELAY = 320;
export const PREVIEW_COUNT = 5;
const SOFT_DROP_FACTOR = 20;

export type Phase = 'falling' | 'clearing' | 'over';

export interface ActivePiece {
  readonly type: PieceType;
  readonly rotation: Rotation;
  readonly x: number;
  readonly y: number;
}

export interface ClearEvent {
  /** Linhas completas (índices do tabuleiro). Vazio num T-spin sem linha. */
  readonly rows: readonly number[];
  readonly tSpin: boolean;
  readonly combo: number;
  readonly backToBack: boolean;
  readonly points: number;
}

export interface EngineEvents {
  move: void;
  rotate: void;
  hold: void;
  /** Queda instantânea: de onde a peça saiu e quantas linhas desceu. */
  hardDrop: { from: ActivePiece; distance: number };
  /** Peça fixada, com as células absolutas que ocupou. */
  lock: { type: PieceType; cells: readonly Cell[] };
  clear: ClearEvent;
  levelUp: number;
  gameOver: void;
}

export interface EngineOptions {
  startLevel?: number;
  random?: Random;
}

/**
 * Regras completas do jogo, sem nada de gráfico, som ou teclado.
 * Quem usa chama `update(ms)` a cada quadro, envia ações e escuta `events`.
 */
export class TetrisEngine {
  readonly board = new Board();
  readonly events = new Emitter<EngineEvents>();
  readonly startLevel: number;

  phase: Phase = 'falling';
  active: ActivePiece | null = null;
  held: PieceType | null = null;
  canHold = true;
  score = 0;
  lines = 0;
  level: number;
  /** Enquanto verdadeiro, a peça desce acelerada. */
  softDropping = false;

  private readonly bag: Bag;
  private combo = -1;
  private backToBack = false;
  private gravityTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private lowestY = 0;
  private lastMoveWasRotation = false;
  private clearTimer = 0;
  private clearingRows: readonly number[] = [];

  constructor({ startLevel = 1, random }: EngineOptions = {}) {
    this.startLevel = startLevel;
    this.level = startLevel;
    this.bag = new Bag(random);
    this.spawn(this.bag.next());
  }

  get next(): PieceType[] {
    return this.bag.peek(PREVIEW_COUNT);
  }

  /** Linhas em animação de limpeza e o progresso dela, de 0 a 1. */
  get clearing(): { rows: readonly number[]; progress: number } {
    return { rows: this.clearingRows, progress: 1 - this.clearTimer / CLEAR_DELAY };
  }

  /** Linha em que a peça atual pousaria se caísse agora. */
  get ghostY(): number {
    if (!this.active) return 0;
    const { type, rotation, x } = this.active;
    let { y } = this.active;
    while (this.board.fits(cellsOf(type, rotation), x, y + 1)) y++;
    return y;
  }

  update(deltaMs: number): void {
    if (this.phase === 'clearing') {
      this.clearTimer = Math.max(0, this.clearTimer - deltaMs);
      if (this.clearTimer === 0) this.finishClear();
      return;
    }
    if (this.phase !== 'falling' || !this.active) return;

    if (this.isGrounded()) {
      this.gravityTimer = 0;
      this.lockTimer += deltaMs;
      if (this.lockTimer >= LOCK_DELAY) this.lock();
      return;
    }

    const normal = gravityInterval(this.level);
    const interval = this.softDropping ? normal / SOFT_DROP_FACTOR : normal;
    this.gravityTimer += deltaMs;
    while (this.gravityTimer >= interval && !this.isGrounded()) {
      this.gravityTimer -= interval;
      this.descend();
      if (this.softDropping) this.score += SOFT_DROP_POINTS;
    }
  }

  move(dx: -1 | 1): boolean {
    if (!this.tryPlace({ dx })) return false;
    this.lastMoveWasRotation = false;
    this.events.emit('move', undefined);
    return true;
  }

  rotate(direction: RotationDirection): boolean {
    if (this.phase !== 'falling' || !this.active) return false;
    const { type, rotation } = this.active;
    const to = rotated(rotation, direction);
    for (const kick of kicksFor(type, rotation, to)) {
      if (this.tryPlace({ dx: kick.x, dy: kick.y, rotation: to })) {
        this.lastMoveWasRotation = true;
        this.events.emit('rotate', undefined);
        return true;
      }
    }
    return false;
  }

  /** Desce uma linha por comando do jogador (usado pelo arrastar no toque). */
  softDropStep(): boolean {
    if (this.phase !== 'falling' || !this.active || this.isGrounded()) return false;
    this.gravityTimer = 0;
    this.descend();
    this.score += SOFT_DROP_POINTS;
    return true;
  }

  hardDrop(): void {
    if (this.phase !== 'falling' || !this.active) return;
    const from = this.active;
    const y = this.ghostY;
    const distance = y - from.y;
    if (distance > 0) this.lastMoveWasRotation = false;
    this.active = { ...from, y };
    this.score += distance * HARD_DROP_POINTS;
    this.events.emit('hardDrop', { from, distance });
    this.lock();
  }

  /** Guarda a peça atual, ou troca pela guardada. Só uma vez por peça. */
  hold(): boolean {
    if (this.phase !== 'falling' || !this.active || !this.canHold) return false;
    const swapped = this.held;
    this.held = this.active.type;
    this.events.emit('hold', undefined);
    this.spawn(swapped ?? this.bag.next());
    this.canHold = false;
    return true;
  }

  private spawn(type: PieceType): void {
    const rotation: Rotation = 0;
    const x = Math.floor((COLS - boxSize(type)) / 2);
    const y = HIDDEN_ROWS - 2;
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lowestY = y;
    this.lastMoveWasRotation = false;
    this.canHold = true;
    this.active = { type, rotation, x, y };

    if (!this.board.fits(cellsOf(type, rotation), x, y)) {
      this.endGame();
      return;
    }
    // Entra já aparecendo na tela, se houver espaço.
    if (!this.isGrounded()) this.descend();
  }

  private isGrounded(): boolean {
    const { type, rotation, x, y } = this.active!;
    return !this.board.fits(cellsOf(type, rotation), x, y + 1);
  }

  private descend(): void {
    this.active = { ...this.active!, y: this.active!.y + 1 };
    this.lastMoveWasRotation = false;
    this.lockTimer = 0;
    if (this.active.y > this.lowestY) {
      this.lowestY = this.active.y;
      this.lockResets = 0;
    }
  }

  /** Aplica um deslocamento ou rotação, se couber, e renova o tempo de fixação. */
  private tryPlace(change: { dx: number; dy?: number; rotation?: Rotation }): boolean {
    if (this.phase !== 'falling' || !this.active) return false;
    const { type } = this.active;
    const rotation = change.rotation ?? this.active.rotation;
    const x = this.active.x + change.dx;
    const y = this.active.y + (change.dy ?? 0);
    if (!this.board.fits(cellsOf(type, rotation), x, y)) return false;

    this.active = { type, rotation, x, y };
    if (this.lockTimer > 0 && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
    return true;
  }

  private lock(): void {
    const { type, rotation, x, y } = this.active!;
    const cells = cellsOf(type, rotation);
    const absolute = cells.map((cell) => ({ x: x + cell.x, y: y + cell.y }));
    const tSpin = this.isTSpin();

    this.board.place(cells, x, y, type);
    this.active = null;
    this.events.emit('lock', { type, cells: absolute });

    // Fixou inteira acima da área visível: não há mais espaço.
    if (absolute.every((cell) => cell.y < HIDDEN_ROWS)) {
      this.endGame();
      return;
    }
    this.scoreClear(this.board.fullRows(), tSpin);
  }

  /** T-spin: último movimento foi giro e três dos quatro cantos do T estão ocupados. */
  private isTSpin(): boolean {
    const { type, x, y } = this.active!;
    if (type !== 'T' || !this.lastMoveWasRotation) return false;
    const corners = [[0, 0], [2, 0], [0, 2], [2, 2]] as const;
    return corners.filter(([cx, cy]) => this.board.isBlocked(x + cx, y + cy)).length >= 3;
  }

  private scoreClear(rows: readonly number[], tSpin: boolean): void {
    const lines = rows.length;
    this.combo = lines > 0 ? this.combo + 1 : -1;
    const combo = Math.max(0, this.combo);
    const difficult = isDifficult(lines, tSpin);
    const backToBack = difficult && this.backToBack;
    const points = clearPoints({ lines, tSpin, level: this.level, combo, backToBack });
    this.score += points;
    if (lines > 0) this.backToBack = difficult;
    if (lines > 0 || tSpin) this.events.emit('clear', { rows, tSpin, combo, backToBack, points });

    if (lines === 0) {
      this.spawn(this.bag.next());
      return;
    }
    this.clearingRows = rows;
    this.clearTimer = CLEAR_DELAY;
    this.phase = 'clearing';
  }

  private finishClear(): void {
    this.board.removeRows(this.clearingRows);
    this.lines += this.clearingRows.length;
    this.clearingRows = [];
    this.phase = 'falling';

    const level = levelFor(this.startLevel, this.lines);
    if (level > this.level) {
      this.level = level;
      this.events.emit('levelUp', level);
    }
    this.spawn(this.bag.next());
  }

  private endGame(): void {
    this.phase = 'over';
    this.softDropping = false;
    this.events.emit('gameOver', undefined);
  }
}
