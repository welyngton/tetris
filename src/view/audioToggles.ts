import type Phaser from 'phaser';
import { audio } from '../audio/AudioEngine';
import type { Rect } from '../layout/layout';
import { save } from '../services/storage';
import { Button } from './Button';

export function musicToggle(scene: Phaser.Scene, rect: Rect, scale: number): Button {
  const icon = () => (save.get().music ? 'musicOn' : 'musicOff');
  const button: Button = new Button(scene, rect, {
    icon: icon(),
    scale,
    onClick: () => {
      save.update({ music: !save.get().music });
      button.setIcon(icon());
    },
  });
  return button;
}

export function soundToggle(scene: Phaser.Scene, rect: Rect, scale: number): Button {
  const icon = () => (save.get().sound ? 'soundOn' : 'soundOff');
  const button: Button = new Button(scene, rect, {
    icon: icon(),
    scale,
    onClick: () => {
      save.update({ sound: !save.get().sound });
      button.setIcon(icon());
      audio.play('click');
    },
  });
  return button;
}
