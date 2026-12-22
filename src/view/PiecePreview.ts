import type Phaser from 'phaser';
import { blockTexture } from '../art/blocks';
import { cellsOf, type PieceType } from '../core/pieces';

/** Miniatura de uma peça, centralizada num ponto. */
export class PiecePreview {
  readonly root: Phaser.GameObjects.Container;
  private readonly blocks: Phaser.GameObjects.Image[];
  private shown: PieceType | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly size: number,
  ) {
    this.root = scene.add.container(x, y).setVisible(false);
    this.blocks = Array.from({ length: 4 }, () =>
      scene.add.image(0, 0, blockTexture(scene, 'I', size)).setOrigin(0),
    );
    this.root.add(this.blocks);
  }

  show(type: PieceType | null, dimmed = false): void {
    this.root.setAlpha(dimmed ? 0.4 : 1);
    if (type === this.shown) return;
    this.shown = type;
    this.root.setVisible(type !== null);
    if (!type) return;

    const cells = cellsOf(type, 0);
    const xs = cells.map((cell) => cell.x);
    const ys = cells.map((cell) => cell.y);
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    const width = Math.max(...xs) - left + 1;
    const height = Math.max(...ys) - top + 1;
    cells.forEach((cell, i) => {
      this.blocks[i]!
        .setTexture(blockTexture(this.scene, type, this.size))
        .setPosition(
          Math.round((cell.x - left - width / 2) * this.size),
          Math.round((cell.y - top - height / 2) * this.size),
        );
    });
  }
}
