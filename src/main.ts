import Phaser from 'phaser';
import { audio } from './audio/AudioEngine';
import { BackgroundScene } from './scenes/BackgroundScene';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { MenuScene } from './scenes/MenuScene';
import { readViewport } from './services/screen';

const { width, height, zoom } = readViewport();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width,
  height,
  zoom,
  backgroundColor: '#0b0e20',
  pixelArt: true,
  // O tamanho é controlado por services/screen.ts, com ampliação inteira.
  scale: { mode: Phaser.Scale.NONE },
  // Dedos simultâneos: mover com um polegar e girar com o outro.
  input: { activePointers: 4 },
  // O som é sintetizado por audio/AudioEngine.ts.
  audio: { noAudio: true },
  disableContextMenu: true,
  banner: false,
  scene: [BootScene, BackgroundScene, MenuScene, GameScene],
});

audio.attach();

// Acesso pelo console durante o desenvolvimento; não entra no build final.
if (import.meta.env.DEV) Object.assign(window, { game });
