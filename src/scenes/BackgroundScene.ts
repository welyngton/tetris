import Phaser from 'phaser';
import {
  cloudTexture,
  LANDSCAPE_KEYS,
  ridgeTexture,
  skyTexture,
  starField,
  starTexture,
  TILE_WIDTH,
} from '../art/landscape';
import { themeIndexFor, THEMES, type Theme } from '../art/palette';
import { VIEWPORT_CHANGED } from '../services/screen';

/** Evento global: outra cena pede o cenário de um nível. */
export const SHOW_LEVEL_THEME = 'show-level-theme';

const MAX_STARS = 90;
const MOTES = 16;
const CROSSFADE_MS = 1400;
/** Velocidade de rolagem em pixels de arte por segundo. */
const CLOUD_SPEED = 2.5;
const RIDGE_SPEEDS = [0.4, 1, 2];

interface Layer {
  tile: Phaser.GameObjects.TileSprite;
  speed: number;
}

/** Paisagem animada atrás do menu e do jogo. Fica sempre ativa. */
export class BackgroundScene extends Phaser.Scene {
  private themeIndex = 0;
  private current: Phaser.GameObjects.Container | null = null;
  private layers: Layer[] = [];
  private scroll = 0;

  constructor() {
    super('background');
  }

  create(): void {
    this.show(this.themeIndex, false);
    const onResize = () => {
      this.clear();
      this.show(this.themeIndex, false);
    };
    const onLevel = (level: number) => {
      const index = themeIndexFor(level);
      if (index !== this.themeIndex) this.show(index, true);
    };
    this.game.events.on(VIEWPORT_CHANGED, onResize);
    this.game.events.on(SHOW_LEVEL_THEME, onLevel);
  }

  override update(_time: number, delta: number): void {
    this.scroll += delta / 1000;
    for (const { tile, speed } of this.layers) {
      tile.tilePositionX = Math.floor(this.scroll * speed) % TILE_WIDTH;
    }
  }

  /** Remove o cenário e libera as texturas feitas para o tamanho anterior. */
  private clear(): void {
    this.tweens.killAll();
    this.children.removeAll(true);
    this.current = null;
    this.layers = [];
    for (const key of this.textures.getTextureKeys()) {
      if (LANDSCAPE_KEYS.test(key)) this.textures.remove(key);
    }
  }

  private show(index: number, fade: boolean): void {
    const previous = this.current;
    this.themeIndex = index;
    this.current = this.build(THEMES[index]!);
    if (!fade || !previous) return;

    this.current.setAlpha(0);
    this.tweens.add({
      targets: this.current,
      alpha: 1,
      duration: CROSSFADE_MS,
      onComplete: () => {
        previous.destroy(true);
        this.layers = this.layers.filter(({ tile }) => tile.active);
      },
    });
  }

  private build(theme: Theme): Phaser.GameObjects.Container {
    const { width, height } = this.scale;
    const root = this.add.container(0, 0);
    root.add(this.add.image(0, 0, skyTexture(this, theme, width, height)).setOrigin(0));
    this.addStars(root, theme, width, height);

    const cloudHeight = Math.round(height * 0.26);
    this.addLayer(root, cloudTexture(this, theme, cloudHeight), height * 0.24, cloudHeight, CLOUD_SPEED);
    const tops = [0.56, 0.66, 0.74];
    tops.forEach((top, layer) => {
      const y = Math.round(height * top);
      const texture = ridgeTexture(this, theme, layer, height - y);
      this.addLayer(root, texture, y, height - y, RIDGE_SPEEDS[layer]!);
    });
    this.addMotes(root, theme, width, height);
    return root;
  }

  private addLayer(
    root: Phaser.GameObjects.Container,
    texture: string,
    y: number,
    height: number,
    speed: number,
  ): void {
    const tile = this.add.tileSprite(0, Math.round(y), this.scale.width, height, texture).setOrigin(0);
    root.add(tile);
    this.layers.push({ tile, speed });
  }

  private addStars(root: Phaser.GameObjects.Container, theme: Theme, width: number, height: number): void {
    for (const star of starField(Math.round(MAX_STARS * theme.stars))) {
      const image = this.add
        .image(Math.floor(star.x * width), Math.floor(star.y * height), starTexture(this, star.bright))
        .setOrigin(0)
        .setAlpha(0.8);
      root.add(image);
      this.tweens.add({
        targets: image,
        alpha: 0.2,
        duration: 900 + star.phase * 2200,
        delay: star.phase * 2000,
        yoyo: true,
        repeat: -1,
        // Poucos degraus de brilho: cintila em vez de esmaecer.
        ease: 'Stepped',
        easeParams: [3],
      });
    }
  }

  private addMotes(root: Phaser.GameObjects.Container, theme: Theme, width: number, height: number): void {
    for (let i = 0; i < MOTES; i++) {
      const mote = this.add
        .image(Phaser.Math.Between(0, width), Phaser.Math.Between(height * 0.55, height), 'pixel')
        .setOrigin(0)
        .setTint(theme.mote)
        .setAlpha(0);
      root.add(mote);
      const duration = Phaser.Math.Between(4000, 8000);
      this.tweens.add({
        targets: mote,
        x: `+=${Phaser.Math.Between(-24, 24)}`,
        y: `-=${Phaser.Math.Between(20, 60)}`,
        alpha: { from: 0, to: 0.9, duration: duration / 2, yoyo: true },
        duration,
        delay: Phaser.Math.Between(0, 5000),
        repeat: -1,
      });
    }
  }
}
