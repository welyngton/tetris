import type Phaser from 'phaser';
import type { IconName } from '../art/icons';
import type { Action } from '../input/actions';
import { GestureTracker, type GestureHandlers } from '../input/GestureTracker';
import type { GameLayout } from '../layout/layout';
import { Button } from './Button';

/** Botões da esquerda para a direita, na ordem de `GameLayout.buttons`. */
export const TOUCH_ACTIONS = [
  'left', 'softDrop', 'right', 'hold', 'hardDrop', 'rotateCw',
] as const satisfies readonly (Action & IconName)[];

export function addTouchButtons(
  scene: Phaser.Scene,
  root: Phaser.GameObjects.Container,
  layout: GameLayout,
  handlers: { press(action: Action): void; release(action: Action): void },
): void {
  layout.buttons.forEach((rect, i) => {
    const action = TOUCH_ACTIONS[i]!;
    root.add(
      new Button(scene, rect, {
        icon: action,
        scale: Math.max(1, Math.floor(rect.width / 14)),
        onPress: () => handlers.press(action),
        onRelease: () => handlers.release(action),
      }),
    );
  });
}

/** Área sobre o tabuleiro que reconhece gestos de toque. O mouse é ignorado. */
export function addGestureArea(
  scene: Phaser.Scene,
  root: Phaser.GameObjects.Container,
  layout: GameLayout,
  handlers: GestureHandlers,
): void {
  const { board, cell } = layout;
  const zone = scene.add.zone(board.x, board.y, board.width, board.height).setOrigin(0).setInteractive();
  const tracker = new GestureTracker(cell, handlers);
  let finger: number | null = null;

  zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
    if (!pointer.wasTouch || finger !== null) return;
    finger = pointer.id;
    tracker.down(pointer.x, pointer.y, scene.time.now);
  });
  const onMove = (pointer: Phaser.Input.Pointer) => {
    if (pointer.id === finger) tracker.drag(pointer.x, pointer.y, scene.time.now);
  };
  const onUp = (pointer: Phaser.Input.Pointer) => {
    if (pointer.id !== finger) return;
    finger = null;
    if (pointer.wasCanceled) tracker.cancel();
    else tracker.up(pointer.x, pointer.y, scene.time.now);
  };
  // O dedo pode sair do tabuleiro no meio do gesto, então segue pela cena inteira.
  scene.input.on('pointermove', onMove);
  scene.input.on('pointerup', onUp);
  scene.input.on('pointerupoutside', onUp);
  zone.once('destroy', () => {
    scene.input.off('pointermove', onMove);
    scene.input.off('pointerup', onUp);
    scene.input.off('pointerupoutside', onUp);
  });
  root.add(zone);
}
