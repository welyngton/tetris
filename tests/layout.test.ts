import { describe, expect, it } from 'vitest';
import { computeLayout, type Rect } from '../src/layout/layout';
import { computeViewport } from '../src/layout/viewport';

const none = { top: 0, right: 0, bottom: 0, left: 0 };
const notch = { top: 47, right: 0, bottom: 34, left: 0 };
const notchSide = { top: 0, right: 47, bottom: 21, left: 47 };

/** Largura e altura CSS, densidade, toque e área segura. */
const SCREENS = {
  'iPhone SE em pé': [375, 667, 2, true, none],
  'iPhone SE no Safari': [375, 553, 2, true, none],
  'iPhone 15 em pé': [393, 852, 3, true, notch],
  'iPhone 15 no Safari': [393, 659, 3, true, none],
  'iPhone 15 deitado': [852, 393, 3, true, notchSide],
  'iPhone SE deitado': [667, 375, 2, true, none],
  'Android 360 em pé': [360, 740, 3, true, none],
  'Android densidade 2.625': [412, 839, 2.625, true, none],
  'Android 360 deitado': [740, 360, 3, true, none],
  'iPad em pé': [820, 1106, 2, true, none],
  'iPad deitado': [1180, 746, 2, true, none],
  'Notebook 1366': [1366, 650, 1, false, none],
  'Full HD': [1920, 950, 1, false, none],
  '4K a 150%': [2560, 1300, 1.5, false, none],
  'Janela estreita no PC': [420, 900, 1, false, none],
} as const;

const overlaps = (a: Rect, b: Rect) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe.each(Object.entries(SCREENS))('%s', (_, [cssWidth, cssHeight, pixelRatio, touch, insets]) => {
  const viewport = computeViewport({ cssWidth, cssHeight, pixelRatio, touch, insets });
  const layout = computeLayout(viewport);
  const panels = layout.mode === 'side' ? [layout.leftPanel, layout.rightPanel] : [layout.leftPanel];

  it('amplia por um número inteiro de pixels físicos', () => {
    const scale = viewport.zoom * pixelRatio;
    expect(scale).toBeCloseTo(Math.round(scale), 6);
  });

  it('mantém tudo dentro da área segura', () => {
    const { width, height } = viewport;
    for (const rect of [layout.board, ...panels, ...layout.buttons]) {
      expect(rect.x).toBeGreaterThanOrEqual(viewport.insets.left);
      expect(rect.y).toBeGreaterThanOrEqual(viewport.insets.top);
      expect(rect.x + rect.width).toBeLessThanOrEqual(width - viewport.insets.right);
      expect(rect.y + rect.height).toBeLessThanOrEqual(height - viewport.insets.bottom);
    }
  });

  it('não sobrepõe tabuleiro, painéis e botões', () => {
    const rects = [layout.board, ...layout.buttons];
    rects.forEach((a, i) => rects.slice(i + 1).forEach((b) => expect(overlaps(a, b)).toBe(false)));
    panels.forEach((panel) => expect(overlaps(panel, layout.board)).toBe(false));
  });

  it('tem tabuleiro e botões de tamanho utilizável', () => {
    expect(layout.board.height * viewport.zoom).toBeGreaterThan(cssHeight * 0.5);
    for (const button of layout.buttons) expect(button.width * viewport.zoom).toBeGreaterThanOrEqual(44);
  });
});
