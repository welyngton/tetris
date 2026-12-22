import type Phaser from 'phaser';
import { PIECE_RAMPS, UI } from '../art/palette';
import { COLS, HIDDEN_ROWS } from '../core/Board';
import { cellsOf, type Cell, type PieceType } from '../core/pieces';
import type { ActivePiece, ClearEvent, TetrisEngine } from '../core/TetrisEngine';
import type { GameLayout } from '../layout/layout';
import { PixelText, textWidth } from './PixelText';

const CLEAR_NAMES = ['', 'Simples', 'Dupla', 'Tripla', 'Tetris!'] as const;
/** Uma linha de letreiro. As grandes usam o dobro do tamanho, quando cabem. */
interface BannerLine {
  text: string;
  color: number;
  big: boolean;
}

const colorOf = (hex: string) => parseInt(hex.slice(1), 16);

/** Efeitos passageiros sobre o tabuleiro: partículas, rastros, clarões e letreiros. */
export class Effects {
  readonly root: Phaser.GameObjects.Container;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layout: GameLayout,
  ) {
    this.root = scene.add.container(layout.board.x, layout.board.y);
  }

  /** Rastro de luz por onde a peça caiu. */
  hardDrop(from: ActivePiece, distance: number): void {
    if (distance < 2) return;
    const { cell } = this.layout;
    const color = colorOf(PIECE_RAMPS[from.type].light);
    const cells = cellsOf(from.type, from.rotation);
    for (const x of new Set(cells.map((c) => c.x))) {
      const top = Math.min(...cells.filter((c) => c.x === x).map((c) => c.y)) + from.y - HIDDEN_ROWS;
      const y = Math.max(0, top);
      const trail = this.light(color, (from.x + x) * cell, y * cell, cell, (top + distance - y) * cell, 0.35);
      this.fade(trail, 220);
    }
    this.scene.cameras.main.shake(70, 1.2 / this.scene.scale.height);
  }

  /** Clarão nas células que acabaram de fixar. */
  lock(cells: readonly Cell[]): void {
    const { cell } = this.layout;
    for (const { x, y } of cells) {
      if (y < HIDDEN_ROWS) continue;
      this.fade(this.light(0xffffff, x * cell, (y - HIDDEN_ROWS) * cell, cell, cell, 0.55), 140);
    }
  }

  clear(event: ClearEvent, engine: TetrisEngine): void {
    for (const row of event.rows) {
      for (let x = 0; x < COLS; x++) {
        const type = engine.board.get(x, row);
        if (type) this.burst(type, x, row - HIDDEN_ROWS, event.rows.length === 4 ? 5 : 3);
      }
    }
    if (event.rows.length === 4) this.scene.cameras.main.shake(180, 2.5 / this.scene.scale.height);
    this.announceClear(event);
  }

  levelUp(level: number): void {
    this.announce([{ text: `Nível ${level}`, color: UI.accent, big: true }], 0.62);
  }

  private announceClear({ rows, tSpin, combo, backToBack, points }: ClearEvent): void {
    const name = CLEAR_NAMES[rows.length]!;
    const lines: BannerLine[] = [{ text: tSpin ? 'T-Spin' : name, color: UI.accent, big: tSpin || rows.length >= 2 }];
    if (tSpin && rows.length > 0) lines.push({ text: name, color: UI.accent, big: false });
    if (backToBack) lines.push({ text: 'Em sequência', color: UI.danger, big: false });
    if (combo > 0) lines.push({ text: `Combo ×${combo}`, color: UI.danger, big: false });
    lines.push({ text: `+${points}`, color: UI.text, big: false });
    this.announce(lines, 0.34);
  }

  /** Letreiro que sobe e some, na altura indicada (0 = topo, 1 = base). */
  private announce(lines: readonly BannerLine[], height: number): void {
    const { board, ui } = this.layout;
    const banner = this.scene.add.container(0, Math.round(board.height * height));
    let y = 0;
    for (const { text, color, big } of lines) {
      const scale = big && textWidth(text, ui * 2) <= board.width ? ui * 2 : ui;
      banner.add(
        new PixelText(this.scene, board.width / 2, y, text, { scale, color, align: 'center', outlined: true }),
      );
      y += 11 * scale;
    }
    this.root.add(banner);
    this.scene.tweens.add({ targets: banner, y: `-=${16 * ui}`, duration: 1100, ease: 'Cubic.Out' });
    this.scene.tweens.add({
      targets: banner,
      alpha: 0,
      delay: 750,
      duration: 350,
      onComplete: () => banner.destroy(true),
    });
  }

  /** Estilhaços de um bloco. */
  private burst(type: PieceType, x: number, y: number, count: number): void {
    const { cell } = this.layout;
    const { light, base, glint } = PIECE_RAMPS[type];
    for (let i = 0; i < count; i++) {
      const color = colorOf([light, base, glint][i % 3]!);
      const size = Math.random() < 0.4 ? 3 : 2;
      const shard = this.light(color, (x + Math.random()) * cell, (y + Math.random()) * cell, size, size, 1);
      const angle = Math.random() * Math.PI * 2;
      const reach = cell * (1 + Math.random() * 2.5);
      const duration = 350 + Math.random() * 450;
      this.scene.tweens.add({
        targets: shard,
        x: shard.x + Math.cos(angle) * reach,
        duration,
        ease: 'Quad.Out',
        onComplete: () => shard.destroy(),
      });
      // Sobe um pouco e cai.
      this.scene.tweens.add({ targets: shard, y: shard.y + reach * 1.4, duration, ease: 'Back.In' });
      this.scene.tweens.add({ targets: shard, alpha: 0, delay: duration * 0.6, duration: duration * 0.4 });
    }
  }

  private light(
    color: number,
    x: number,
    y: number,
    width: number,
    height: number,
    alpha: number,
  ): Phaser.GameObjects.Image {
    const image = this.scene.add
      .image(Math.round(x), Math.round(y), 'pixel')
      .setOrigin(0)
      .setDisplaySize(width, height)
      .setTint(color)
      .setAlpha(alpha);
    this.root.add(image);
    return image;
  }

  private fade(target: Phaser.GameObjects.Image, duration: number): void {
    this.scene.tweens.add({ targets: target, alpha: 0, duration, onComplete: () => target.destroy() });
  }
}
