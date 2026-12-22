/**
 * Gera os ícones do jogo em public/, sem dependências: uma peça T em pixel art.
 * Rode com `npm run icons` só se quiser mudar o desenho; os PNGs ficam no repositório.
 */
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const GRID = 48;
const BLOCK = 12;
const COLORS = {
  sky: ['#1d1f4e', '#383073', '#6b3f8c', '#a94f8d'],
  edge: '#412664',
  light: '#e3a4f7',
  base: '#b567dd',
  shade: '#7c43b4',
  glint: '#ffe9ff',
};

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function draw() {
  const pixels = Array.from({ length: GRID }, (_, y) =>
    Array(GRID).fill(COLORS.sky[Math.floor((y / GRID) * COLORS.sky.length)]),
  );
  const rect = (color, x, y, w, h) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) pixels[j][i] = color;
  };
  for (const [cx, cy] of [[1, 0], [0, 1], [1, 1], [2, 1]]) {
    const x = 6 + cx * BLOCK;
    const y = 12 + cy * BLOCK;
    const inner = BLOCK - 2;
    rect(COLORS.edge, x, y, BLOCK, BLOCK);
    rect(COLORS.base, x + 1, y + 1, inner, inner);
    rect(COLORS.light, x + 1, y + 1, inner, 1);
    rect(COLORS.light, x + 1, y + 1, 1, inner);
    rect(COLORS.shade, x + 1, y + inner, inner, 1);
    rect(COLORS.shade, x + inner, y + 1, 1, inner);
    rect(COLORS.glint, x + 3, y + 3, 2, 1);
    rect(COLORS.glint, x + 3, y + 3, 1, 2);
  }
  return pixels;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function png(pixels, size) {
  const rows = Array.from({ length: size }, (_, y) => {
    const source = pixels[Math.floor((y * GRID) / size)];
    const row = Array.from({ length: size }, (_, x) => rgb(source[Math.floor((x * GRID) / size)]));
    return Buffer.from([0, ...row.flat()]);
  });
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const pixels = draw();
for (const size of [192, 528]) {
  writeFileSync(new URL(`../public/icon-${size}.png`, import.meta.url), png(pixels, size));
}
