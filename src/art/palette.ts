import type { PieceType } from '../core/pieces';

/** Rampa de cores de um bloco, do brilho ao contorno. O matiz muda junto com a luz. */
export interface Ramp {
  glint: string;
  light: string;
  base: string;
  shade: string;
  edge: string;
}

export const PIECE_RAMPS: Readonly<Record<PieceType, Ramp>> = {
  I: { glint: '#e6fff4', light: '#86f2e0', base: '#35c9d0', shade: '#1f8bb0', edge: '#18466e' },
  O: { glint: '#fffbe0', light: '#ffe580', base: '#fbbf3f', shade: '#d98329', edge: '#7c3f24' },
  T: { glint: '#ffe9ff', light: '#e3a4f7', base: '#b567dd', shade: '#7c43b4', edge: '#412664' },
  S: { glint: '#f7ffdc', light: '#c3ee78', base: '#74cb52', shade: '#3b9556', edge: '#1d4f4b' },
  Z: { glint: '#ffeade', light: '#ffa18c', base: '#f05a5f', shade: '#b8345a', edge: '#5f1c44' },
  J: { glint: '#e8f1ff', light: '#95bbff', base: '#5483ee', shade: '#3a55bd', edge: '#232c6c' },
  L: { glint: '#fff1da', light: '#ffc07c', base: '#f78d3c', shade: '#c55a2e', edge: '#662b2d' },
};

export const UI = {
  text: 0xf6f1e4,
  muted: 0x9fa9cb,
  accent: 0xffd166,
  danger: 0xff8a75,
  ink: '#0b0e20',
  panel: '#161a33',
  panelLight: '#454f82',
  panelEdge: '#2b3259',
  boardDark: '#0e1126',
  boardLight: '#14182f',
  button: '#262d55',
  buttonLight: '#5b67a4',
  buttonShade: '#171b38',
} as const;

/** Cenário de fundo. Muda conforme o nível sobe. */
export interface Theme {
  name: string;
  /** Do alto do céu até o horizonte. */
  sky: readonly string[];
  /** Sol ou lua. */
  orb: { light: string; base: string; glow: string; x: number; y: number };
  cloud: { light: string; shade: string };
  /** Montanhas, da mais distante à mais próxima: corpo e linha de luz. */
  ridges: readonly { body: string; rim: string }[];
  /** Quantidade de estrelas, de 0 a 1. */
  stars: number;
  /** Partículas que flutuam: vagalumes, neve, pólen. */
  mote: number;
}

export const THEMES: readonly Theme[] = [
  {
    name: 'Entardecer',
    sky: ['#1d1f4e', '#383073', '#6b3f8c', '#a94f8d', '#e06f7d', '#f9a26c', '#fdd086'],
    orb: { light: '#fff6cf', base: '#ffe09a', glow: '#fbb57a', x: 0.72, y: 0.5 },
    cloud: { light: '#f3a08e', shade: '#b45c8c' },
    ridges: [
      { body: '#7d4685', rim: '#c56a8b' },
      { body: '#4b3270', rim: '#7e4b89' },
      { body: '#251f49', rim: '#45356b' },
    ],
    stars: 0.45,
    mote: 0xffd98a,
  },
  {
    name: 'Noite',
    sky: ['#0a0f2b', '#101a42', '#18295c', '#223d74', '#30578b', '#4a7a9f'],
    orb: { light: '#ffffff', base: '#dfe9f5', glow: '#3f6490', x: 0.24, y: 0.2 },
    cloud: { light: '#3f638f', shade: '#274672' },
    ridges: [
      { body: '#28497a', rim: '#4b7ba3' },
      { body: '#183058', rim: '#305585' },
      { body: '#0c1734', rim: '#1f3560' },
    ],
    stars: 1,
    mote: 0xc8f28a,
  },
  {
    name: 'Aurora',
    sky: ['#081a2c', '#0b2f3f', '#0f4c53', '#1b7365', '#45a077', '#94cf90'],
    orb: { light: '#f7fff0', base: '#d6f5d6', glow: '#2f8a72', x: 0.78, y: 0.16 },
    cloud: { light: '#3b9a80', shade: '#1c6a68' },
    ridges: [
      { body: '#1e6468', rim: '#5fb491' },
      { body: '#12414f', rim: '#2b7672' },
      { body: '#081f30', rim: '#1a4a55' },
    ],
    stars: 0.9,
    mote: 0xe8fff2,
  },
  {
    name: 'Amanhecer',
    sky: ['#3d5a99', '#5c82ba', '#8aaed0', '#bfcfda', '#f0d9cc', '#ffd0ae'],
    orb: { light: '#ffffff', base: '#fff3d2', glow: '#ffdcae', x: 0.3, y: 0.46 },
    cloud: { light: '#fbeae0', shade: '#c5bdd3' },
    ridges: [
      { body: '#8a95bd', rim: '#c9c3d3' },
      { body: '#566a9d', rim: '#8495bf' },
      { body: '#2b3a68', rim: '#4d6294' },
    ],
    stars: 0.08,
    mote: 0xfff6d8,
  },
  {
    name: 'Brasa',
    sky: ['#1c0f22', '#3a1530', '#661f3a', '#9d313c', '#d3553d', '#f28f4b'],
    orb: { light: '#ffe9bd', base: '#ff9d5c', glow: '#c9483d', x: 0.64, y: 0.34 },
    cloud: { light: '#a53d42', shade: '#6d2540' },
    ridges: [
      { body: '#6b233d', rim: '#c04f42' },
      { body: '#40172f', rim: '#7b2a40' },
      { body: '#1b0c1d', rim: '#43182f' },
    ],
    stars: 0.3,
    mote: 0xffb066,
  },
];

/** Cada cenário dura dois níveis. */
export function themeIndexFor(level: number): number {
  return Math.floor((level - 1) / 2) % THEMES.length;
}
