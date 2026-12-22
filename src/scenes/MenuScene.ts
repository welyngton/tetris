import Phaser from 'phaser';
import { audio } from '../audio/AudioEngine';
import { blockTexture } from '../art/blocks';
import { UI } from '../art/palette';
import { panelTexture } from '../art/panels';
import type { PieceType } from '../core/pieces';
import { MARGIN, uiScale } from '../layout/layout';
import { currentViewport, VIEWPORT_CHANGED } from '../services/screen';
import { save } from '../services/storage';
import { musicToggle, soundToggle } from '../view/audioToggles';
import { Button } from '../view/Button';
import { PixelText } from '../view/PixelText';
import { SHOW_LEVEL_THEME } from './BackgroundScene';

/** Cada letra do título é montada com blocos de uma peça. */
const LOGO: readonly { type: PieceType; rows: readonly string[] }[] = [
  { type: 'Z', rows: ['###', '.#.', '.#.', '.#.', '.#.'] },
  { type: 'L', rows: ['###', '#..', '##.', '#..', '###'] },
  { type: 'O', rows: ['###', '.#.', '.#.', '.#.', '.#.'] },
  { type: 'S', rows: ['##.', '#.#', '##.', '#.#', '#.#'] },
  { type: 'I', rows: ['#', '#', '#', '#', '#'] },
  { type: 'T', rows: ['.##', '#..', '.#.', '..#', '##.'] },
];
const LOGO_HEIGHT = 5;
const LOGO_WIDTH = LOGO.reduce((sum, { rows }) => sum + rows[0]!.length + 1, -1);

const MAX_START_LEVEL = 15;

const HELP_KEYBOARD = ['Setas movem e giram', 'Espaço derruba', 'C guarda   P pausa'];
const HELP_TOUCH = ['Toque gira, arraste move', 'Deslize para derrubar', 'ou use os botões'];

/** Tela inicial: título, nível de partida e ajuda rápida. */
export class MenuScene extends Phaser.Scene {
  private levelText!: PixelText;

  constructor() {
    super('menu');
  }

  create(): void {
    this.build(true);
    this.game.events.emit(SHOW_LEVEL_THEME, save.get().startLevel);
    const onResize = () => {
      this.tweens.killAll();
      this.children.removeAll(true);
      this.build(false);
    };
    this.game.events.on(VIEWPORT_CHANGED, onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.game.events.off(VIEWPORT_CHANGED, onResize));

    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.code === 'Enter' || event.code === 'Space') this.startGame();
      if (event.code === 'ArrowLeft') this.changeLevel(-1);
      if (event.code === 'ArrowRight') this.changeLevel(1);
    });
  }

  private build(animate: boolean): void {
    const viewport = currentViewport(this.game);
    const { width, height, insets, touch } = viewport;
    const ui = uiScale(viewport);
    const center = Math.floor(width / 2);

    const block = Math.min(
      Math.floor((width - 24) / LOGO_WIDTH),
      Math.floor((height * 0.22) / LOGO_HEIGHT),
      18 * ui,
    );
    const logoHeight = block * LOGO_HEIGHT;
    const panelWidth = 156 * ui;
    const panelHeight = 74 * ui;
    const helpStep = 12 * ui;
    const gap = Math.min(20 * ui, Math.floor(height * 0.05));
    const total = logoHeight + gap + panelHeight + gap + helpStep * 3;
    let y = insets.top + Math.floor((height - insets.top - insets.bottom - total) / 2);

    this.addLogo(center - Math.floor((LOGO_WIDTH * block) / 2), y, block, animate);
    y += logoHeight + gap;
    this.addPanel(center - panelWidth / 2, y, panelWidth, panelHeight, ui);
    y += panelHeight + gap;
    (touch ? HELP_TOUCH : HELP_KEYBOARD).forEach((text, i) => {
      new PixelText(this, center, y + i * helpStep, text, { scale: ui, align: 'center', outlined: true });
    });

    const size = 20 * ui;
    const top = insets.top + MARGIN;
    const right = width - insets.right - MARGIN - size;
    soundToggle(this, { x: right, y: top, width: size, height: size }, ui);
    musicToggle(this, { x: right - size - 4 * ui, y: top, width: size, height: size }, ui);
  }

  private addLogo(left: number, top: number, block: number, animate: boolean): void {
    let x = left;
    LOGO.forEach(({ type, rows }, index) => {
      const letter = this.add.container(x, top);
      rows.forEach((row, dy) =>
        [...row].forEach((char, dx) => {
          if (char !== '#') return;
          letter.add(this.add.image(dx * block, dy * block, blockTexture(this, type, block)).setOrigin(0));
        }),
      );
      x += (rows[0]!.length + 1) * block;
      if (!animate) return;
      letter.y = -block * LOGO_HEIGHT;
      this.tweens.add({ targets: letter, y: top, delay: index * 80, duration: 500, ease: 'Bounce.Out' });
    });
  }

  private addPanel(x: number, y: number, width: number, height: number, ui: number): void {
    const center = x + width / 2;
    this.add.image(x, y, panelTexture(this, width, height)).setOrigin(0);
    const padding = 9 * ui;
    const size = 20 * ui;
    this.levelText = new PixelText(this, center, y + padding + 6 * ui, '', { scale: ui, align: 'center' });
    this.showLevel();
    const arrow = (left: number, icon: 'left' | 'right', step: number) =>
      new Button(this, { x: left, y: y + padding, width: size, height: size }, {
        icon,
        scale: ui,
        onClick: () => this.changeLevel(step),
      });
    arrow(x + padding, 'left', -1);
    arrow(x + width - padding - size, 'right', 1);

    const playHeight = 26 * ui;
    const { best } = save.get();
    const playY = y + padding + size + (best > 0 ? 4 : 9) * ui;
    new Button(this, { x: x + padding, y: playY, width: width - padding * 2, height: playHeight }, {
      label: 'Jogar',
      scale: ui * 2,
      color: UI.accent,
      onClick: () => this.startGame(),
    });
    if (best > 0) {
      new PixelText(this, center, playY + playHeight + 4 * ui, `Recorde ${best}`, {
        scale: ui,
        color: UI.muted,
        align: 'center',
      });
    }
  }

  private changeLevel(step: number): void {
    const startLevel = Phaser.Math.Wrap(save.get().startLevel + step, 1, MAX_START_LEVEL + 1);
    save.update({ startLevel });
    this.showLevel();
    audio.play('move');
    this.game.events.emit(SHOW_LEVEL_THEME, startLevel);
  }

  private showLevel(): void {
    this.levelText.write(`Nível ${save.get().startLevel}`);
  }

  private startGame(): void {
    audio.play('click');
    this.scene.start('game');
  }
}
