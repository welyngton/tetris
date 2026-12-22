import type Phaser from 'phaser';
import { blockTexture, ghostTexture } from '../art/blocks';
import { boardTexture, FRAME } from '../art/panels';
import { COLS, HIDDEN_ROWS, VISIBLE_ROWS } from '../core/Board';
import { cellsOf, type PieceType } from '../core/pieces';
import type { TetrisEngine } from '../core/TetrisEngine';
import type { GameLayout } from '../layout/layout';

/** Fração da animação de limpeza gasta no clarão, antes de as células sumirem. */
const FLASH_PART = 0.35;

/** Desenha o tabuleiro a partir do estado do motor. Não guarda estado de jogo. */
export class BoardView {
  readonly root: Phaser.GameObjects.Container;
  private readonly cells: Phaser.GameObjects.Image[] = [];
  private readonly ghosts: Phaser.GameObjects.Image[] = [];
  private readonly actives: Phaser.GameObjects.Image[] = [];
  private readonly flashes: Phaser.GameObjects.Image[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layout: GameLayout,
  ) {
    const { board, cell } = layout;
    this.root = scene.add.container(board.x, board.y);
    const frame = scene.add.image(-FRAME, -FRAME, boardTexture(scene, COLS, VISIBLE_ROWS, cell));
    this.root.add(frame.setOrigin(0));

    const block = () => scene.add.image(0, 0, blockTexture(scene, 'I', cell)).setOrigin(0).setVisible(false);
    for (let y = 0; y < VISIBLE_ROWS; y++) {
      for (let x = 0; x < COLS; x++) this.cells.push(block().setPosition(x * cell, y * cell));
    }
    for (let i = 0; i < 4; i++) {
      this.ghosts.push(block());
      this.actives.push(block());
      this.flashes.push(scene.add.image(0, 0, 'pixel').setOrigin(0).setVisible(false));
    }
    this.root.add([...this.cells, ...this.ghosts, ...this.actives, ...this.flashes]);
  }

  render(engine: TetrisEngine): void {
    this.renderBoard(engine);
    this.renderActive(engine);
  }

  private renderBoard(engine: TetrisEngine): void {
    const { cell } = this.layout;
    const { rows, progress } = engine.clearing;
    // As células somem do centro para as bordas.
    const hole = Math.max(0, (progress - FLASH_PART) / (1 - FLASH_PART)) * (COLS / 2);

    for (let y = 0; y < VISIBLE_ROWS; y++) {
      const clearing = rows.includes(y + HIDDEN_ROWS);
      for (let x = 0; x < COLS; x++) {
        const type = engine.board.get(x, y + HIDDEN_ROWS);
        const gone = clearing && Math.abs(x + 0.5 - COLS / 2) < hole;
        this.show(this.cells[y * COLS + x]!, gone ? null : type);
      }
    }
    this.flashes.forEach((flash, i) => {
      const row = rows[i];
      const visible = row !== undefined && progress < FLASH_PART;
      flash.setVisible(visible);
      if (visible) {
        flash.setPosition(0, (row - HIDDEN_ROWS) * cell).setDisplaySize(COLS * cell, cell);
      }
    });
  }

  private renderActive(engine: TetrisEngine): void {
    const { active } = engine;
    const over = engine.phase === 'over';
    const cells = active && !over ? cellsOf(active.type, active.rotation) : [];
    const ghostY = engine.ghostY;
    for (let i = 0; i < 4; i++) {
      const offset = cells[i];
      const ghost = this.ghosts[i]!;
      const image = this.actives[i]!;
      if (!active || !offset) {
        ghost.setVisible(false);
        image.setVisible(false);
        continue;
      }
      this.placeAt(image, active.x + offset.x, active.y + offset.y);
      this.placeAt(ghost, active.x + offset.x, ghostY + offset.y);
      image.setTexture(blockTexture(this.scene, active.type, this.layout.cell));
      ghost.setTexture(ghostTexture(this.scene, active.type, this.layout.cell));
      if (ghostY === active.y) ghost.setVisible(false);
    }
  }

  private placeAt(image: Phaser.GameObjects.Image, x: number, y: number): void {
    const { cell } = this.layout;
    image.setPosition(x * cell, (y - HIDDEN_ROWS) * cell).setVisible(y >= HIDDEN_ROWS);
  }

  private show(image: Phaser.GameObjects.Image, type: PieceType | null): void {
    image.setVisible(type !== null);
    if (type) image.setTexture(blockTexture(this.scene, type, this.layout.cell));
  }
}
