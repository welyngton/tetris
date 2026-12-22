import Phaser from 'phaser';
import { audio } from '../audio/AudioEngine';
import { UI } from '../art/palette';
import { TetrisEngine } from '../core/TetrisEngine';
import { KEY_ACTIONS, type Action } from '../input/actions';
import { PlayerInput } from '../input/PlayerInput';
import { computeLayout } from '../layout/layout';
import { currentViewport, VIEWPORT_CHANGED } from '../services/screen';
import { save } from '../services/storage';
import { BoardView } from '../view/BoardView';
import { Dialog, type DialogOptions } from '../view/Dialog';
import { Effects } from '../view/Effects';
import { Hud } from '../view/Hud';
import { addGestureArea, addTouchButtons } from '../view/TouchControls';
import { SHOW_LEVEL_THEME } from './BackgroundScene';

type State = 'playing' | 'paused' | 'over';

/** Um quadro muito longo (aba travada) não pode derrubar a peça de uma vez. */
const MAX_FRAME_MS = 100;
/** Pausa entre o fim da partida e a janela de resultado, para ver o que houve. */
const GAME_OVER_DELAY = 700;

/** A partida: liga o motor às entradas, ao desenho e ao som. */
export class GameScene extends Phaser.Scene {
  private engine!: TetrisEngine;
  private controls!: PlayerInput;
  private board!: BoardView;
  private hud!: Hud;
  private effects!: Effects;
  private dialog: Dialog | null = null;
  private state: State = 'playing';
  private isRecord = false;

  constructor() {
    super('game');
  }

  create(): void {
    this.engine = new TetrisEngine({ startLevel: save.get().startLevel });
    this.controls = new PlayerInput(this.engine);
    this.state = 'playing';
    this.isRecord = false;
    this.dialog = null;

    this.buildView();
    this.bindEngine();
    this.bindDevice();
    audio.startMusic(this.engine.level);
    this.game.events.emit(SHOW_LEVEL_THEME, this.engine.level);
  }

  override update(_time: number, delta: number): void {
    if (this.state === 'playing') {
      const elapsed = Math.min(delta, MAX_FRAME_MS);
      this.controls.update(elapsed);
      this.engine.update(elapsed);
    }
    this.board.render(this.engine);
    this.hud.render(this.engine);
  }

  /** Monta a tela para o tamanho atual. A partida continua a mesma no motor. */
  private buildView(): void {
    const viewport = currentViewport(this.game);
    const layout = computeLayout(viewport);
    this.board = new BoardView(this, layout);
    const controls = this.add.container(0, 0);
    if (viewport.touch) {
      addGestureArea(this, controls, layout, {
        move: (direction) => this.whilePlaying(() => this.engine.move(direction)),
        softDrop: () => this.whilePlaying(() => this.engine.softDropStep()),
        hardDrop: () => this.press('hardDrop'),
        rotate: () => this.press('rotateCw'),
        hold: () => this.press('hold'),
      });
      addTouchButtons(this, controls, layout, {
        press: (action) => this.press(action),
        release: (action) => this.controls.release(action),
      });
    }
    this.hud = new Hud(this, layout, {
      onPause: () => this.pause(),
      onHold: () => this.press('hold'),
    });
    this.effects = new Effects(this, layout);
    this.showDialog();
  }

  private rebuildView(): void {
    this.controls.releaseAll();
    this.tweens.killAll();
    this.children.removeAll(true);
    this.dialog = null;
    this.buildView();
  }

  private bindEngine(): void {
    const { engine } = this;
    const { events } = engine;
    events.on('move', () => audio.play('move'));
    events.on('rotate', () => audio.play('rotate'));
    events.on('hold', () => audio.play('hold'));
    events.on('hardDrop', ({ from, distance }) => {
      audio.play('hardDrop');
      this.effects.hardDrop(from, distance);
    });
    events.on('lock', ({ cells }) => {
      audio.play('lock');
      this.effects.lock(cells);
    });
    events.on('clear', (event) => {
      audio.play(event.rows.length === 4 || event.tSpin ? 'tetris' : 'clear');
      this.effects.clear(event, engine);
    });
    events.on('levelUp', (level) => {
      audio.play('levelUp');
      audio.setLevel(level);
      this.effects.levelUp(level);
      this.game.events.emit(SHOW_LEVEL_THEME, level);
    });
    events.on('gameOver', () => this.finish());
  }

  /** Teclado, mudança de tamanho e perda de foco. */
  private bindDevice(): void {
    const onResize = () => this.rebuildView();
    const onLeave = () => this.pause();
    this.game.events.on(VIEWPORT_CHANGED, onResize);
    this.game.events.on(Phaser.Core.Events.BLUR, onLeave);
    this.game.events.on(Phaser.Core.Events.HIDDEN, onLeave);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(VIEWPORT_CHANGED, onResize);
      this.game.events.off(Phaser.Core.Events.BLUR, onLeave);
      this.game.events.off(Phaser.Core.Events.HIDDEN, onLeave);
      audio.stopMusic();
    });

    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => this.onKeyDown(event));
    this.input.keyboard?.on('keyup', (event: KeyboardEvent) => {
      const action = KEY_ACTIONS[event.code];
      if (action) this.controls.release(action);
    });
  }

  private onKeyDown(event: KeyboardEvent): void {
    const action = KEY_ACTIONS[event.code];
    // Evita rolar a página, mas deixa passar atalhos do navegador como Ctrl+C.
    if (action && !event.metaKey && !(event.ctrlKey && event.code !== 'ControlLeft')) event.preventDefault();
    if (event.repeat) return;

    if (event.code === 'KeyP' || event.code === 'Escape') {
      if (this.state === 'paused') this.resume();
      else this.pause();
    } else if (event.code === 'Enter' && this.dialog) {
      if (this.state === 'paused') this.resume();
      else this.restart();
    } else if (action) {
      this.press(action);
    }
  }

  private press(action: Action): void {
    this.whilePlaying(() => this.controls.press(action));
  }

  private whilePlaying(run: () => void): void {
    if (this.state === 'playing') run();
  }

  private pause(): void {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.controls.releaseAll();
    audio.stopMusic();
    this.showDialog();
  }

  private resume(): void {
    this.state = 'playing';
    this.dialog?.destroy(true);
    this.dialog = null;
    audio.resumeMusic();
  }

  private restart(): void {
    audio.play('click');
    this.scene.restart();
  }

  private finish(): void {
    this.state = 'over';
    this.controls.releaseAll();
    audio.stopMusic();
    audio.play('gameOver');
    const { score } = this.engine;
    this.isRecord = score > save.get().best;
    if (this.isRecord) save.update({ best: score });
    this.time.delayedCall(GAME_OVER_DELAY, () => this.showDialog());
  }

  /** Mostra a janela do estado atual, se houver uma. */
  private showDialog(): void {
    if (this.state === 'playing' || this.dialog) return;
    this.dialog = new Dialog(this, {
      ...(this.state === 'paused' ? this.pauseDialog() : this.resultDialog()),
      ui: computeLayout(currentViewport(this.game)).ui,
    });
  }

  private pauseDialog(): Omit<DialogOptions, 'ui'> {
    return {
      title: 'Pausa',
      audioToggles: true,
      buttons: [
        { label: 'Continuar', onClick: () => this.resume() },
        { label: 'Recomeçar', onClick: () => this.restart() },
        { label: 'Menu', onClick: () => this.scene.start('menu') },
      ],
    };
  }

  private resultDialog(): Omit<DialogOptions, 'ui'> {
    const { score, lines, level } = this.engine;
    return {
      title: 'Fim de jogo',
      lines: [
        { text: `${score} pontos` },
        { text: `${lines} linhas   Nível ${level}`, color: UI.muted },
        this.isRecord
          ? { text: 'Novo recorde!', color: UI.accent }
          : { text: `Recorde ${save.get().best}`, color: UI.muted },
      ],
      buttons: [
        { label: 'Jogar de novo', onClick: () => this.restart() },
        { label: 'Menu', onClick: () => this.scene.start('menu') },
      ],
    };
  }
}
