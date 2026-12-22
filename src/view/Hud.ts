import type Phaser from 'phaser';
import { UI } from '../art/palette';
import { panelTexture } from '../art/panels';
import type { TetrisEngine } from '../core/TetrisEngine';
import { MARGIN, type GameLayout, type Rect } from '../layout/layout';
import { save } from '../services/storage';
import { musicToggle, soundToggle } from './audioToggles';
import { Button } from './Button';
import { PiecePreview } from './PiecePreview';
import { PixelText, textWidth } from './PixelText';

const GAP = 4;
/** Tamanho dos blocos nas miniaturas, conforme o espaço dos painéis. */
const MINI_BLOCK = { stack: 6, side: 8 };

interface StatValues {
  score: number;
  best: number;
  level: number;
  lines: number;
}

/** Placar, peça guardada, próximas peças e botões de pausa e som. */
export class Hud {
  readonly root: Phaser.GameObjects.Container;
  private readonly stats: Partial<Record<keyof StatValues, PixelText>> = {};
  private readonly nexts: PiecePreview[] = [];
  private hold!: PiecePreview;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layout: GameLayout,
    private readonly actions: { onPause(): void; onHold(): void },
  ) {
    this.root = scene.add.container(0, 0);
    if (layout.mode === 'stack') this.buildStack();
    else this.buildSide();
  }

  render(engine: TetrisEngine): void {
    const values: StatValues = {
      score: engine.score,
      best: Math.max(save.get().best, engine.score),
      level: engine.level,
      lines: engine.lines,
    };
    for (const key of Object.keys(this.stats) as (keyof StatValues)[]) this.stats[key]?.write(values[key]);
    const { next } = engine;
    this.nexts.forEach((preview, i) => preview.show(next[i] ?? null));
    this.hold.show(engine.held, !engine.canHold);
  }

  /** Celular em pé: tudo numa faixa acima do tabuleiro. */
  private buildStack(): void {
    const { leftPanel: bar, ui } = this.layout;
    const gap = GAP * ui;
    const slot = 27 * ui;
    const units = bar.width / ui;
    const count = units >= 235 ? 3 : units >= 195 ? 2 : 1;

    const holdWidth = 38 * ui;
    const nextWidth = Math.max(count * slot + 6 * ui, holdWidth);
    const buttonWidth = 22 * ui;
    const right = bar.x + bar.width;
    const nextX = right - buttonWidth - gap - nextWidth;

    this.buildHold({ x: bar.x, y: bar.y, width: holdWidth, height: bar.height });
    this.panel({ x: nextX, y: bar.y, width: nextWidth, height: bar.height }, 'Próx.');
    for (let i = 0; i < count; i++) {
      const x = nextX + nextWidth / 2 + (i - (count - 1) / 2) * slot;
      this.addNext(Math.round(x), bar.y + 30 * ui);
    }

    const buttonHeight = Math.floor((bar.height - gap) / 2);
    const buttonX = right - buttonWidth;
    this.pauseButton({ x: buttonX, y: bar.y, width: buttonWidth, height: buttonHeight });
    this.root.add(
      soundToggle(
        this.scene,
        { x: buttonX, y: bar.y + buttonHeight + gap, width: buttonWidth, height: buttonHeight },
        ui,
      ),
    );

    const left = bar.x + holdWidth + gap;
    const width = nextX - gap - left;
    const center = left + Math.floor(width / 2);
    const scoreScale = textWidth('000000', ui * 2) <= width ? ui * 2 : ui;
    this.stats.score = this.text(center, bar.y + 4 * ui, 0, scoreScale, UI.text);
    this.inlineStat('level', 'Nível', left, width, bar.y + 25 * ui);
    this.inlineStat('lines', 'Linhas', left, width, bar.y + 37 * ui);
  }

  /** Telas largas: painéis dos dois lados do tabuleiro. */
  private buildSide(): void {
    const { leftPanel, rightPanel, buttons, ui } = this.layout;
    const gap = MARGIN * ui;
    const { width } = leftPanel;
    const holdHeight = 44 * ui;
    const rowHeight = 23 * ui;
    // Num celular deitado e baixo, encurta os painéis para não encostar nos botões.
    const limit = Math.min(leftPanel.y + leftPanel.height, ...buttons.map((button) => button.y - GAP));
    const available = limit - leftPanel.y;

    this.buildHold({ x: leftPanel.x, y: leftPanel.y, width, height: holdHeight });
    const all: [keyof StatValues, string][] = [
      ['score', 'Pontos'],
      ['level', 'Nível'],
      ['lines', 'Linhas'],
      ['best', 'Recorde'],
    ];
    const statsY = leftPanel.y + holdHeight + gap;
    const fitting = Math.floor((available - holdHeight - gap - 8 * ui) / rowHeight);
    const shown = all.slice(0, Math.max(3, fitting));
    this.panel({ x: leftPanel.x, y: statsY, width, height: shown.length * rowHeight + 6 * ui });
    shown.forEach(([key, label], i) => {
      const x = leftPanel.x + 7 * ui;
      const y = statsY + 7 * ui + i * rowHeight;
      this.root.add(new PixelText(this.scene, x, y, label, { scale: ui, color: UI.muted }));
      const color = key === 'score' ? UI.accent : UI.text;
      const value = new PixelText(this.scene, x, y + 10 * ui, 0, { scale: ui, color });
      this.stats[key] = value;
      this.root.add(value);
    });

    const slot = 22 * ui;
    const buttonSize = Math.floor((width - GAP * ui * 2) / 3);
    const slots = Math.floor((available - buttonSize - gap - 21 * ui) / slot);
    const count = Math.max(2, Math.min(5, slots));
    const nextHeight = 19 * ui + count * slot;
    this.panel({ x: rightPanel.x, y: rightPanel.y, width, height: nextHeight }, 'Próximas');
    for (let i = 0; i < count; i++) {
      this.addNext(rightPanel.x + Math.floor(width / 2), rightPanel.y + 28 * ui + i * slot);
    }

    const y = rightPanel.y + nextHeight + gap;
    const rect = (i: number): Rect => ({
      x: rightPanel.x + i * (buttonSize + GAP * ui),
      y,
      width: buttonSize,
      height: buttonSize,
    });
    this.pauseButton(rect(0));
    this.root.add([soundToggle(this.scene, rect(1), ui), musicToggle(this.scene, rect(2), ui)]);
  }

  private buildHold(rect: Rect): void {
    const { ui } = this.layout;
    const panel = this.panel(rect, rect.width >= 50 * ui ? 'Guardada' : 'Guard.');
    // Tocar no painel também guarda a peça.
    panel.setInteractive({ useHandCursor: true }).on('pointerdown', this.actions.onHold);
    this.hold = new PiecePreview(
      this.scene,
      rect.x + Math.floor(rect.width / 2),
      rect.y + 29 * ui,
      MINI_BLOCK[this.layout.mode] * ui,
    );
    this.root.add(this.hold.root);
  }

  private panel(rect: Rect, title?: string): Phaser.GameObjects.Image {
    const { ui } = this.layout;
    const image = this.scene.add
      .image(rect.x, rect.y, panelTexture(this.scene, rect.width, rect.height))
      .setOrigin(0);
    this.root.add(image);
    if (title) this.text(rect.x + Math.floor(rect.width / 2), rect.y + 7 * ui, title, ui, UI.muted, false);
    return image;
  }

  private addNext(x: number, y: number): void {
    const preview = new PiecePreview(this.scene, x, y, MINI_BLOCK[this.layout.mode] * this.layout.ui);
    this.nexts.push(preview);
    this.root.add(preview.root);
  }

  private pauseButton(rect: Rect): void {
    this.root.add(
      new Button(this.scene, rect, { icon: 'pause', scale: this.layout.ui, onClick: this.actions.onPause }),
    );
  }

  private text(
    x: number,
    y: number,
    text: string | number,
    scale: number,
    color: number,
    outlined = true,
  ): PixelText {
    const label = new PixelText(this.scene, x, y, text, { scale, color, align: 'center', outlined });
    this.root.add(label);
    return label;
  }

  /** Rótulo à esquerda e valor à direita, na mesma linha. */
  private inlineStat(key: 'level' | 'lines', label: string, x: number, width: number, y: number): void {
    const { ui } = this.layout;
    const inset = Math.max(0, Math.floor((width - 70 * ui) / 2));
    const style = { scale: ui, outlined: true } as const;
    this.root.add(new PixelText(this.scene, x + inset, y, label, { ...style, color: UI.text }));
    const value = new PixelText(this.scene, x + width - inset, y, 0, {
      ...style,
      color: UI.accent,
      align: 'right',
    });
    this.stats[key] = value;
    this.root.add(value);
  }
}
