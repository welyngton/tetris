/** Espera antes de começar a repetir (DAS) e intervalo entre repetições (ARR). */
export const REPEAT_DELAY = 165;
export const REPEAT_INTERVAL = 40;

export type Direction = -1 | 1;

/**
 * Repetição do movimento lateral enquanto o botão está pressionado.
 * Com os dois lados pressionados, vale o último; ao soltá-lo, volta ao outro.
 */
export class AutoRepeat {
  private readonly pressed: Direction[] = [];
  private timer = 0;

  constructor(private readonly onMove: (direction: Direction) => void) {}

  press(direction: Direction): void {
    if (this.pressed.includes(direction)) return;
    this.pressed.push(direction);
    this.timer = REPEAT_DELAY;
    this.onMove(direction);
  }

  release(direction: Direction): void {
    const index = this.pressed.indexOf(direction);
    if (index < 0) return;
    this.pressed.splice(index, 1);
    this.timer = REPEAT_DELAY;
  }

  reset(): void {
    this.pressed.length = 0;
  }

  update(deltaMs: number): void {
    const direction = this.pressed.at(-1);
    if (direction === undefined) return;
    this.timer -= deltaMs;
    while (this.timer <= 0) {
      this.timer += REPEAT_INTERVAL;
      this.onMove(direction);
    }
  }
}
