/** Tudo o que o jogador pode mandar a peça fazer, venha de teclado, botão ou gesto. */
export type Action = 'left' | 'right' | 'softDrop' | 'hardDrop' | 'rotateCw' | 'rotateCcw' | 'hold';

/** Teclas por posição física (`KeyboardEvent.code`), para funcionar em qualquer layout. */
export const KEY_ACTIONS: Readonly<Record<string, Action>> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowDown: 'softDrop',
  KeyS: 'softDrop',
  ArrowUp: 'rotateCw',
  KeyW: 'rotateCw',
  KeyX: 'rotateCw',
  KeyZ: 'rotateCcw',
  ControlLeft: 'rotateCcw',
  Space: 'hardDrop',
  KeyC: 'hold',
  ShiftLeft: 'hold',
  ShiftRight: 'hold',
};
