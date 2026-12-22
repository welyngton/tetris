import Phaser from 'phaser';
import { ICON_SIZE, iconTexture, type IconName } from '../art/icons';
import { UI } from '../art/palette';
import { buttonTexture } from '../art/panels';
import type { Rect } from '../layout/layout';
import { PixelText, textHeight } from './PixelText';

export interface ButtonOptions {
  icon?: IconName;
  label?: string;
  /** Ampliação do ícone ou do texto. */
  scale?: number;
  color?: number;
  onPress?: () => void;
  onRelease?: () => void;
  /** Dispara ao soltar sobre o botão, como um clique. */
  onClick?: () => void;
}

/** Quanto o conteúdo afunda quando o botão é pressionado. */
const PRESS_DEPTH = 2;

/** Botão em pixel art para mouse e toque. */
export class Button extends Phaser.GameObjects.Container {
  private readonly face: Phaser.GameObjects.Image;
  private readonly content: Phaser.GameObjects.Container;
  private iconImage: Phaser.GameObjects.Image | null = null;
  private pressed = false;

  constructor(
    scene: Phaser.Scene,
    private readonly rect: Rect,
    private readonly options: ButtonOptions,
  ) {
    super(scene, rect.x, rect.y);
    const { width, height } = rect;
    this.face = scene.add.image(0, 0, buttonTexture(scene, width, height, false)).setOrigin(0);
    this.content = scene.add.container(0, 0);
    this.add([this.face, this.content]);
    this.addContent();

    this.face.setInteractive({ useHandCursor: true });
    this.face.on('pointerdown', () => this.setPressed(true));
    this.face.on('pointerup', () => {
      const clicked = this.pressed;
      this.setPressed(false);
      if (clicked) options.onClick?.();
    });
    this.face.on('pointerout', () => this.setPressed(false));
    scene.add.existing(this);
  }

  setIcon(icon: IconName): void {
    this.iconImage?.setTexture(iconTexture(this.scene, icon));
  }

  private addContent(): void {
    const { width, height } = this.rect;
    const { icon, label, scale = 1, color = UI.text } = this.options;
    if (icon) {
      const size = ICON_SIZE * scale;
      this.iconImage = this.scene.add
        .image(Math.floor((width - size) / 2), Math.floor((height - size) / 2) - 1, iconTexture(this.scene, icon))
        .setOrigin(0)
        .setScale(scale)
        .setTint(color);
      this.content.add(this.iconImage);
    }
    if (label) {
      const y = Math.floor((height - textHeight(scale)) / 2) - 1;
      this.content.add(
        new PixelText(this.scene, Math.floor(width / 2), y, label, { scale, color, align: 'center' }),
      );
    }
  }

  private setPressed(pressed: boolean): void {
    if (pressed === this.pressed) return;
    this.pressed = pressed;
    const { width, height } = this.rect;
    this.face.setTexture(buttonTexture(this.scene, width, height, pressed));
    this.content.y = pressed ? PRESS_DEPTH : 0;
    if (pressed) this.options.onPress?.();
    else this.options.onRelease?.();
  }
}
