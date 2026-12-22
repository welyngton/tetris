import type Phaser from 'phaser';
import type { Theme } from './palette';
import { drawTexture, px, type Ctx } from './texture';

/** Prefixos das texturas de cenário, que dependem do tamanho da tela e são descartáveis. */
export const LANDSCAPE_KEYS = /^(sky|ridge|cloud)-/;

/** Largura das camadas que se repetem ao rolar. */
export const TILE_WIDTH = 512;

/** Matriz de Bayer 4x4: mistura duas cores num padrão regular de pontos. */
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const;

const threshold = (x: number, y: number) => (BAYER[y & 3]![x & 3]! + 0.5) / 16;

/** Ruído fixo por posição: o mesmo cenário em toda partida. */
function hash(n: number): number {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}

/** Céu em faixas com pontilhado entre as cores, mais o sol ou a lua. */
export function skyTexture(scene: Phaser.Scene, theme: Theme, width: number, height: number): string {
  return drawTexture(scene, `sky-${theme.name}-${width}x${height}`, width, height, (ctx) => {
    const { sky, orb } = theme;
    const horizon = Math.round(height * 0.82);
    for (let y = 0; y < height; y++) {
      const position = Math.min(y / horizon, 1) * (sky.length - 1);
      const band = Math.min(Math.floor(position), sky.length - 2);
      // Faixas lisas com transição curta entre elas, em vez de degradê contínuo.
      const mix = Math.min(1, Math.max(0, (position - band - 0.3) / 0.6));
      px(ctx, sky[band]!, 0, y, width, 1);
      for (let x = 0; x < width; x++) {
        if (mix > threshold(x, y)) px(ctx, sky[band + 1]!, x, y);
      }
    }
    const radius = Math.round(Math.min(width, height) * 0.085);
    const cx = Math.round(width * orb.x);
    const cy = Math.round(height * orb.y);
    glow(ctx, orb.glow, cx, cy, radius, radius * 2.4);
    disc(ctx, orb.base, cx, cy, radius);
    disc(ctx, orb.light, cx - Math.round(radius * 0.18), cy - Math.round(radius * 0.18), radius * 0.72);
  });
}

function disc(ctx: Ctx, color: string, cx: number, cy: number, radius: number): void {
  for (let y = -Math.ceil(radius); y <= radius; y++) {
    const half = Math.floor(Math.sqrt(Math.max(0, radius * radius - y * y)));
    if (half > 0) px(ctx, color, cx - half, cy + y, half * 2 + 1, 1);
  }
}

/** Halo pontilhado, mais ralo quanto mais longe. */
function glow(ctx: Ctx, color: string, cx: number, cy: number, from: number, to: number): void {
  for (let y = -Math.ceil(to); y <= to; y++) {
    for (let x = -Math.ceil(to); x <= to; x++) {
      const distance = Math.hypot(x, y);
      const strength = 1 - (distance - from) / (to - from);
      if (strength > 0 && strength * 0.75 > threshold(cx + x, cy + y)) px(ctx, color, cx + x, cy + y);
    }
  }
}

/** Altura da serra em cada coluna. Só usa ondas de período inteiro, então emenda ao rolar. */
function ridgeHeight(x: number, layer: number): number {
  const t = (x / TILE_WIDTH) * Math.PI * 2;
  // Ondas triangulares dão picos; frequências ímpares evitam repetição visível.
  const peak = (frequency: number, phase: number) =>
    Math.abs((((t * frequency) / (Math.PI * 2) + phase) % 1) * 2 - 1);
  const p = layer * 0.37;
  return (
    peak(3 + layer * 2, p) * 0.5 +
    peak(7 + layer * 2, p * 2.1) * 0.28 +
    peak(17 + layer * 4, p * 3.3) * 0.14 +
    peak(41, p * 1.7) * 0.08
  );
}

/** Uma camada de montanhas; a mais próxima ganha pinheiros. */
export function ridgeTexture(
  scene: Phaser.Scene,
  theme: Theme,
  layer: number,
  height: number,
): string {
  const { body, rim } = theme.ridges[layer]!;
  const nearest = layer === theme.ridges.length - 1;
  return drawTexture(scene, `ridge-${theme.name}-${layer}-${height}`, TILE_WIDTH, height, (ctx) => {
    const relief = height * (nearest ? 0.22 : 0.55);
    const base = height * (nearest ? 0.3 : 0.05);
    const topAt = (x: number) => Math.round(base + ridgeHeight(x, layer) * relief);

    for (let x = 0; x < TILE_WIDTH; x++) {
      const top = topAt(x);
      px(ctx, body, x, top, 1, height - top);
      if (nearest) continue;
      // Encosta voltada para a luz: faixa clara que se desfaz em pontilhado.
      const lit = topAt((x + 1) % TILE_WIDTH) <= top;
      const depth = lit ? relief * 0.5 : 1;
      for (let y = 0; y < depth; y++) {
        if (1 - y / depth > threshold(x, top + y)) px(ctx, rim, x, top + y);
      }
    }
    if (!nearest) return;
    for (let i = 0, x = 4; x < TILE_WIDTH - 8; i++, x += 5 + Math.floor(hash(i) * 11)) {
      const size = Math.round(height * (0.1 + hash(i + 50) * 0.16));
      pine(ctx, body, rim, x, topAt(x) + 3, size);
    }
  });
}

/** Pinheiro em degraus, com um fio de luz de um lado. */
function pine(ctx: Ctx, body: string, rim: string, x: number, bottom: number, size: number): void {
  for (let i = 0; i < size; i++) {
    const tier = (i % 5) / 2;
    const half = Math.floor((i / size) * size * 0.22 + tier);
    const y = bottom - size + i;
    px(ctx, body, x - half, y, half * 2 + 1, 1);
    if (i % 5 > 2) px(ctx, rim, x + half, y);
  }
}

/** Nuvens achatadas, em duas cores. */
export function cloudTexture(scene: Phaser.Scene, theme: Theme, height: number): string {
  return drawTexture(scene, `cloud-${theme.name}-${height}`, TILE_WIDTH, height, (ctx) => {
    for (let i = 0; i < 6; i++) {
      const width = 36 + Math.floor(hash(i + 9) * 54);
      const left = Math.floor((i * TILE_WIDTH) / 6 + hash(i) * 14);
      const y = Math.floor(6 + hash(i + 20) * (height - 14));
      for (let row = 0; row < 7; row++) {
        const inset = Math.floor(Math.abs(row - 4.5) * width * 0.09 * (row < 5 ? 1 : 2));
        const shift = Math.floor(hash(i * 7 + row) * 7) - 3;
        const color = row < 3 ? theme.cloud.light : theme.cloud.shade;
        px(ctx, color, Math.max(0, left + inset + shift), y + row, Math.max(2, width - inset * 2), 1);
      }
    }
  });
}

/** Posição e brilho das estrelas, como frações da tela. */
export function starField(count: number): { x: number; y: number; bright: boolean; phase: number }[] {
  return Array.from({ length: count }, (_, i) => ({
    x: hash(i + 1),
    y: hash(i + 101) ** 1.4 * 0.55,
    bright: hash(i + 201) > 0.82,
    phase: hash(i + 301),
  }));
}

export function starTexture(scene: Phaser.Scene, bright: boolean): string {
  return drawTexture(scene, bright ? 'star-bright' : 'star', 3, 3, (ctx) => {
    if (bright) {
      ctx.globalAlpha = 0.5;
      px(ctx, '#ffffff', 1, 0, 1, 3);
      px(ctx, '#ffffff', 0, 1, 3, 1);
      ctx.globalAlpha = 1;
    }
    px(ctx, '#ffffff', 1, 1);
  });
}

/** Um pixel branco: base das partículas e dos efeitos de luz. */
export function pixelTexture(scene: Phaser.Scene): string {
  return drawTexture(scene, 'pixel', 1, 1, (ctx) => px(ctx, '#ffffff', 0, 0));
}
