// Pure image-sizing math (no astro:assets), unit-tested by scripts/images.test.mjs.

/** Sources at least this tall relative to their width are shown whole. */
export const PORTRAIT_RATIO = 0.85;

export interface Dimensions {
  width: number;
  height: number;
}

export type Fit = 'cover' | 'contain';

/** Screenshots of a phone or a narrow window are shown whole; everything else fills its box. */
export function fitFor(meta: Dimensions): Fit {
  return meta.height >= meta.width * PORTRAIT_RATIO ? 'contain' : 'cover';
}

/** Widths (CSS lengths) at which a 16:10 picture is painted, from 1024 px and below. */
export interface CoverBox {
  wide: string;
  narrow: string;
}

/** `sizes` of a cover: a picture with another ratio is painted wider or narrower than a 16:10 one. */
export function coverSizes(meta: Dimensions, box: CoverBox): string {
  const k = meta.width / meta.height / (16 / 10);
  const painted = (width: string) => (Math.abs(k - 1) < 0.01 ? width : `calc(${width} * ${k.toFixed(3)})`);
  return `(min-width: 1024px) ${painted(box.wide)}, ${painted(box.narrow)}`;
}

export interface ThumbLayout {
  /** Cell width in the single-column modal (up to 1023 px viewports). */
  maxWidth: number;
  /** Cell width on phones (≤ 600 px viewports). */
  mobileMaxWidth: number;
  /** Side column of the two-column modal (from 1280 px). */
  sideWidth: number;
  /** One cell of the strip of three (1024–1279 px): a CSS length, it follows the viewport. */
  stripWidth: string;
}

/** Modal thumbnail: a fixed 16:10 crop that fills its cell, so its width is the cell width in each layout. */
export function thumbSizes(opts: ThumbLayout) {
  return {
    sizes: `(min-width: 1280px) ${opts.sideWidth}px, (min-width: 1024px) ${opts.stripWidth}, (max-width: 600px) ${opts.mobileMaxWidth}px, ${opts.maxWidth}px`,
  };
}
