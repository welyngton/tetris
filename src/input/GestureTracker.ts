export interface GestureHandlers {
  move(direction: -1 | 1): void;
  softDrop(): void;
  hardDrop(): void;
  rotate(): void;
  hold(): void;
}

/** Até aqui, um toque pode ser "tocar" ou "deslizar rápido". Depois disso é arrasto. */
const QUICK_MS = 220;
/** Distâncias em células do tabuleiro. */
const TAP_DISTANCE = 0.6;
const SWIPE_DISTANCE = 1.5;

/**
 * Gestos de um dedo sobre o tabuleiro:
 * tocar gira, arrastar move ou desce, deslizar rápido para baixo derruba,
 * deslizar para cima guarda a peça.
 */
export class GestureTracker {
  private start: { x: number; y: number; time: number } | null = null;
  private anchorX = 0;
  private anchorY = 0;
  private dragged = false;

  constructor(
    private readonly cellSize: number,
    private readonly handlers: GestureHandlers,
  ) {}

  down(x: number, y: number, time: number): void {
    this.start = { x, y, time };
    this.anchorX = x;
    this.anchorY = y;
    this.dragged = false;
  }

  drag(x: number, y: number, time: number): void {
    if (!this.start) return;
    const totalX = Math.abs(x - this.start.x);
    const totalY = Math.abs(y - this.start.y);

    // Só anda para o lado se o gesto for mais horizontal que vertical ou já for um arrasto.
    if (this.dragged || totalX > totalY) {
      while (Math.abs(x - this.anchorX) >= this.cellSize) {
        const direction = x > this.anchorX ? 1 : -1;
        this.anchorX += direction * this.cellSize;
        this.anchorY = y;
        this.dragged = true;
        this.handlers.move(direction);
      }
    }
    if (time - this.start.time <= QUICK_MS) return;
    while (y - this.anchorY >= this.cellSize) {
      this.anchorY += this.cellSize;
      this.anchorX = x;
      this.dragged = true;
      this.handlers.softDrop();
    }
  }

  up(x: number, y: number, time: number): void {
    const start = this.start;
    this.start = null;
    if (!start || this.dragged) return;

    const dx = (x - start.x) / this.cellSize;
    const dy = (y - start.y) / this.cellSize;
    if (Math.hypot(dx, dy) < TAP_DISTANCE) {
      if (time - start.time <= QUICK_MS * 2) this.handlers.rotate();
      return;
    }
    if (Math.abs(dy) < SWIPE_DISTANCE || Math.abs(dy) < Math.abs(dx)) return;
    if (dy > 0) this.handlers.hardDrop();
    else this.handlers.hold();
  }

  cancel(): void {
    this.start = null;
  }
}
