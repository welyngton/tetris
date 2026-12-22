import { PIECE_TYPES, type PieceType } from './pieces';

/** Fonte de números em [0, 1). Injetável para que os testes sejam determinísticos. */
export type Random = () => number;

/**
 * Sorteio "7-bag": embaralha as sete peças e só repete depois de entregar todas.
 * Evita longas esperas pela mesma peça.
 */
export class Bag {
  private pending: PieceType[] = [];

  constructor(private readonly random: Random = Math.random) {}

  /** Próximas peças, sem retirá-las da fila. */
  peek(count: number): PieceType[] {
    while (this.pending.length < count) this.refill();
    return this.pending.slice(0, count);
  }

  next(): PieceType {
    if (this.pending.length === 0) this.refill();
    return this.pending.shift()!;
  }

  private refill(): void {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j]!, bag[i]!];
    }
    this.pending.push(...bag);
  }
}
