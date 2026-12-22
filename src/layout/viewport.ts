/**
 * Resolução do jogo em "pixels de arte".
 *
 * Tudo é desenhado numa tela pequena e ampliado por um número INTEIRO de pixels
 * físicos. Assim cada pixel de arte tem sempre o mesmo tamanho e fica nítido em
 * qualquer aparelho, inclusive nos de densidade fracionária.
 */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Viewport {
  /** Tamanho do jogo em pixels de arte. */
  width: number;
  height: number;
  /** Pixels CSS por pixel de arte. */
  zoom: number;
  /** Área coberta por entalhe, câmera ou barra de gestos, em pixels de arte. */
  insets: Insets;
  /** O aparelho é operado por toque? */
  touch: boolean;
}

export interface ScreenInfo {
  cssWidth: number;
  cssHeight: number;
  pixelRatio: number;
  /** Em pixels CSS. */
  insets: Insets;
  touch: boolean;
}

/** Menor tela de arte que ainda comporta a interface em cada orientação. */
const MIN_PORTRAIT = { width: 180, height: 380 };
const MIN_LANDSCAPE = { width: 380, height: 300 };

export function computeViewport(screen: ScreenInfo): Viewport {
  const { cssWidth, cssHeight, pixelRatio, insets, touch } = screen;
  const deviceWidth = cssWidth * pixelRatio;
  const deviceHeight = cssHeight * pixelRatio;
  const min = deviceHeight >= deviceWidth ? MIN_PORTRAIT : MIN_LANDSCAPE;
  const scale = Math.max(
    1,
    Math.floor(Math.min(deviceWidth / min.width, deviceHeight / min.height)),
  );
  const zoom = scale / pixelRatio;
  const toArt = (css: number) => Math.ceil(css / zoom);

  return {
    width: Math.max(1, Math.ceil(deviceWidth / scale)),
    height: Math.max(1, Math.ceil(deviceHeight / scale)),
    zoom,
    insets: {
      top: toArt(insets.top),
      right: toArt(insets.right),
      bottom: toArt(insets.bottom),
      left: toArt(insets.left),
    },
    touch,
  };
}
