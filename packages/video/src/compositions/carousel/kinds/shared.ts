import {
  contrast,
  layerColors,
  LAYER_STEP,
  paper,
  pickerFor,
  type CarouselFormat,
  type CutoutPalette,
} from '@reelkit/brand';
import type { CarouselSlide } from '@reelkit/schema';

/**
 * What every slide template gets: its slide, the palette, the format and the size of the
 * content box it lays itself out in (coordinates start at the box's top left corner).
 */
export interface TemplateProps<S extends CarouselSlide = CarouselSlide> {
  slide: S;
  p: CutoutPalette;
  format: CarouselFormat;
  /** Width and height of the content box. */
  cw: number;
  ch: number;
  /** Prefix of the SVG filter ids of this slide. */
  id: string;
}

/** Colors of a giant word: three layers when the palette allows, else two (D-026 rule). */
export function bigColors(p: CutoutPalette, avoid: readonly string[] = []): string[] {
  return layerColors(p, 3, avoid) ?? layerColors(p, 2, avoid) ?? layerColors(p, 2)!;
}

/** Offset of the paper layers of a giant word at this size. */
export const stepOf = (size: number) => Math.round(size * LAYER_STEP);

/** Baseline that centers the capitals of a giant word (cap height about 0.72 em) on `center`. */
export const baselineFor = (center: number, size: number) => center + 0.36 * size;

/** An accent for text on the paper: the first of these colors that reads at 4.5:1. */
export function accentOn(p: CutoutPalette): string {
  return (
    [paper.navy, paper.sky, paper.lavender, paper.white, paper.ink].find(
      (c) => c !== p.bg && contrast(c, p.bg) >= 4.5,
    ) ?? p.text
  );
}

/** Colors of an office object in the palette (as the reels pass them, D-026). */
export const objectColors = (p: CutoutPalette) => ({
  a: p.motifs[0],
  b: p.motifs[1],
  c: p.motifs[2],
  hole: p.bg,
  ink: p.text,
  pick: pickerFor(p),
});

/** Paper of a tag and the text color that reads on it. */
export function tagColors(p: CutoutPalette, i: number): { color: string; ink: string } {
  const color = p.motifs[i % p.motifs.length]!;
  const ink = contrast(paper.white, color) >= 4.5 ? paper.white : paper.ink;
  return { color, ink };
}

/**
 * Width in px of a rubber stamp of `word` at `size` (VerdictStamp: Bricolage Grotesque 800 in
 * capitals with 0.05 em tracking, padding and border), a generous estimate: no metrics table
 * exists for that font. Used to keep a stamp inside the content box.
 */
export const stampWidth = (word: string, size: number) => (word.length * 0.7 + 0.92) * size;

/** Center x of a stamp whose right edge stays `margin` px inside the content box. */
export const stampX = (word: string, size: number, cw: number, margin = 16) =>
  cw - margin - stampWidth(word, size) / 2;
