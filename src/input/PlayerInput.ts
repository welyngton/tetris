import type { TetrisEngine } from '../core/TetrisEngine';
import type { Action } from './actions';
import { AutoRepeat } from './AutoRepeat';

/** Traduz ações pressionadas e soltas em comandos para o motor do jogo. */
export class PlayerInput {
  private readonly repeat: AutoRepeat;

  constructor(private readonly engine: TetrisEngine) {
    this.repeat = new AutoRepeat((direction) => engine.move(direction));
  }

  press(action: Action): void {
    switch (action) {
      case 'left':
        return this.repeat.press(-1);
      case 'right':
        return this.repeat.press(1);
      case 'softDrop':
        this.engine.softDropping = true;
        return;
      case 'hardDrop':
        return this.engine.hardDrop();
      case 'rotateCw':
        this.engine.rotate(1);
        return;
      case 'rotateCcw':
        this.engine.rotate(-1);
        return;
      case 'hold':
        this.engine.hold();
        return;
    }
  }

  release(action: Action): void {
    if (action === 'left') this.repeat.release(-1);
    if (action === 'right') this.repeat.release(1);
    if (action === 'softDrop') this.engine.softDropping = false;
  }

  /** Solta tudo. Necessário ao pausar ou perder o foco, quando o "soltar" não chega. */
  releaseAll(): void {
    this.repeat.reset();
    this.engine.softDropping = false;
  }

  update(deltaMs: number): void {
    this.repeat.update(deltaMs);
  }
}
