import { contrast } from './color';
import { paper, visibleOn, type CutoutPalette } from './cutout';
import { GLYPH_SAFETY, headlineWidth } from './measure';
import type { Box } from './stage';

/**
 * Carousels in the Manifesto direction (D-048, spec 2026-11-27): the shared rules of the slides,
 * used by the video, the pipeline and the checks.
 */

// ------------------------------------------------------------------------ giant word colors

/** The front of a giant word is large text: 3:1 on the paper (WCAG large text). */
export const FRONT_ON_PAPER = 3;

/**
 * Sets chosen by eye in the carousel lab, tried first: front, middle, back. Light papers take a
 * dark front.
 */
const PREFERRED: Record<string, readonly (readonly string[])[]> = {
  notte: [
    [paper.white, paper.sky, paper.blue],
    [paper.lavender, paper.blue, paper.sky],
  ],
  blu: [[paper.white, paper.sky, paper.navy]],
  viola: [[paper.white, paper.navy, paper.lavender]],
  ghiaccio: [[paper.blue, paper.navy]],
  azzurro: [[paper.navy, paper.white, paper.blue]],
};

/** Paper colors a layer may take, in the order the search tries them. */
const CANDIDATES = [
  paper.white,
  paper.sky,
  paper.lavender,
  paper.ice,
  paper.blue,
  paper.violet,
  paper.navy,
] as const;

/**
 * A stack of layers (front first) on a paper: the front reads on the paper (3:1), every layer
 * shows on the one behind it, and every layer shows on the paper too, since the offset leaves an
 * edge of each one on it (D-026).
 */
export function validLayers(set: readonly string[], bg: string): boolean {
  if (set.length === 0 || set.includes(bg)) return false;
  if (contrast(set[0]!, bg) < FRONT_ON_PAPER) return false;
  if (!set.every((c) => visibleOn(c, bg))) return false;
  for (let i = 0; i < set.length - 1; i++) {
    if (!visibleOn(set[i]!, set[i + 1]!)) return false;
  }
  return true;
}

/** Every ordered pick of `n` distinct candidates, in a fixed order. */
function* stacks(n: number, pool: readonly string[], prefix: string[] = []): Generator<string[]> {
  if (prefix.length === n) {
    yield prefix;
    return;
  }
  for (const c of pool) if (!prefix.includes(c)) yield* stacks(n, pool, [...prefix, c]);
}

/**
 * Colors of a giant word cut from stacked paper, front first: the palette's preferred set when it
 * holds, otherwise the first valid stack of the candidates. `avoid` lists fronts already used
 * (the first word of a cover pair). Null when no stack of that size meets the rule.
 */
export function layerColors(
  p: CutoutPalette,
  layers: 2 | 3,
  avoid: readonly string[] = [],
): string[] | null {
  const fits = (set: readonly string[]) =>
    set.length === layers && !avoid.includes(set[0]!) && validLayers(set, p.bg);
  for (const pref of PREFERRED[p.key] ?? []) {
    const options = layers === 3 ? [pref] : [pref.slice(0, 2), [pref[0]!, pref[2]!]];
    for (const set of options) if (set.every(Boolean) && fits(set)) return [...set];
  }
  for (const set of stacks(layers, CANDIDATES)) if (fits(set)) return set;
  return null;
}

// ------------------------------------------------------------------------- formats and layout

/** Instagram (4:5, the largest ratio of the publishing API) and TikTok (9:16) slides. */
export type CarouselFormat = 'ig' | 'tiktok';

/**
 * Size of each format and the box every template lays itself out in: Instagram keeps 96 px at
 * the sides (the 3:4 grid tile cuts 34), TikTok the reel safe zone (its interface covers the
 * right column and the bottom).
 */
export const carouselFormats: Record<
  CarouselFormat,
  { width: number; height: number; content: Box }
> = {
  ig: { width: 1080, height: 1350, content: { x: 96, y: 110, w: 888, h: 1150 } },
  tiktok: { width: 1080, height: 1920, content: { x: 64, y: 250, w: 866, h: 1190 } },
};

/** Slide kinds, as in @reelkit/schema (brand does not depend on the schema). */
export type CarouselKindName = 'cover' | 'word' | 'points' | 'tags' | 'cta';

/**
 * Title of each template: size in px, the lines it has room for, and its width as a share of the
 * content box (the points title leaves the top right to the giant object, the tags title to the
 * paper blob, which covered a one-line title that ran to the edge). The cover's title is its `lead`.
 */
export const templateTitle: Record<
  CarouselKindName,
  { size: number; lines: number; width: number }
> = {
  cover: { size: 104, lines: 1, width: 1 },
  word: { size: 100, lines: 2, width: 1 },
  points: { size: 100, lines: 3, width: 0.6 },
  tags: { size: 104, lines: 2, width: 0.78 },
  cta: { size: 104, lines: 2, width: 0.92 },
};

/** Where a giant word goes: its width as a share of the content box, its largest and smallest size. */
export type BigSlot = 'cover-one' | 'cover-a' | 'cover-b' | 'word' | 'numeral' | 'tag';
export const bigSlots: Record<BigSlot, { width: number; cap: number; floor: number }> = {
  'cover-one': { width: 0.98, cap: 420, floor: 240 },
  'cover-a': { width: 0.62, cap: 460, floor: 260 },
  'cover-b': { width: 0.98, cap: 420, floor: 240 },
  word: { width: 1, cap: 400, floor: 220 },
  numeral: { width: 0.3, cap: 230, floor: 230 },
  tag: { width: 0.8, cap: 170, floor: 110 },
};

/** Offset of each paper layer behind a giant word, as a share of its size (14 px at 400). */
export const LAYER_STEP = 0.035;

/**
 * The size of a giant word in its slot: the largest that fits the slot width (layers and the
 * kerning margin included), at most the cap. `fits` is false under the floor: the word is too
 * long for a poster and the check refuses it.
 */
export function fitBig(
  text: string,
  slot: BigSlot,
  format: CarouselFormat,
): { size: number; fits: boolean } {
  const s = bigSlots[slot];
  const width = carouselFormats[format].content.w * s.width;
  const perPx = headlineWidth(text, 1) * GLYPH_SAFETY + 2 * LAYER_STEP;
  const size = Math.min(s.cap, Math.floor(width / perPx));
  return { size, fits: size >= s.floor };
}

/** Words of a title, with the highlighted part (and what is glued to it) as one token. */
function titleTokens(text: string, keep?: string): string[] {
  const split = (s: string) => s.split(/\s+/).filter(Boolean);
  const i = keep ? text.indexOf(keep) : -1;
  if (!keep || i < 0) return split(text);
  const before = text.slice(0, i);
  const after = text.slice(i + keep.length);
  const head = /\S*$/.exec(before)?.[0] ?? '';
  const tail = /^\S*/.exec(after)?.[0] ?? '';
  return [
    ...split(before.slice(0, before.length - head.length)),
    head + keep + tail,
    ...split(after.slice(tail.length)),
  ];
}

/**
 * A title broken into lines in the headline font, word by word as a browser would, but decided
 * here so the slide and the check agree line for line: the templates draw these lines as they
 * are. `keep` (the highlighted part) never breaks across lines. The metrics measure a little
 * wider than Chrome (plan Task 1), so a line never overflows its width on the slide.
 */
export function wrapTitle(text: string, size: number, width: number, keep?: string): string[] {
  const space = headlineWidth(' ', size);
  const lines: string[] = [];
  let line: string[] = [];
  let w = 0;
  for (const word of titleTokens(text, keep)) {
    const ww = headlineWidth(word, size);
    if (line.length > 0 && w + space + ww > width) {
      lines.push(line.join(' '));
      line = [word];
      w = ww;
    } else {
      w += (line.length > 0 ? space : 0) + ww;
      line.push(word);
    }
  }
  if (line.length > 0) lines.push(line.join(' '));
  return lines;
}

/** How many lines `wrapTitle` gives. */
export function titleLines(text: string, size: number, width: number, keep?: string): number {
  return wrapTitle(text, size, width, keep).length;
}

/** Widest line of a wrapped text, in px, measured as `wrapTitle` measures it. */
export function widestLine(lines: readonly string[], size: number): number {
  return Math.max(0, ...lines.map((l) => headlineWidth(l, size)));
}

/**
 * Text blocks of the templates in the headline font, besides the titles: size in px, width as a
 * share of the content box, and the lines each has room for. The templates break them with
 * `wrapTitle` and the check counts the same lines (D-048, final review of the carousels).
 */
export const carouselText = {
  /** Cover sub line, anchored to the bottom of the content box. */
  coverSub: { size: 44, width: 0.72, lines: 2, lineHeight: 1.12 },
  /** Word slide body, from BODY_Y down. */
  wordBody: { size: 58, width: 0.93, lines: 4, lineHeight: 1.12 },
  /** Each numbered point of a points slide. */
  point: { size: 62, width: 0.78, lines: 2, lineHeight: 1.12 },
  /** Tags slide body: its lines also have to fit the room left under the tags. */
  tagsBody: { size: 56, width: 0.86, lines: 2, lineHeight: 1.12 },
} as const;

/** Top of the body of a word slide, in the content box. */
export const WORD_BODY_Y = 820;

/**
 * Layout of a tags slide, shared by the template and the check: tag size and height, where the
 * tags start and end, where the body starts and how many body lines fit under them.
 */
export function tagsLayout(
  tags: readonly string[],
  titleLines: number,
  format: CarouselFormat,
): {
  size: number;
  h: number;
  top: number;
  step: number;
  last: number;
  bodyY: number;
  bodyLines: number;
} {
  const three = tags.length === 3;
  const t = templateTitle.tags;
  const size = Math.min(three ? 130 : 170, ...tags.map((name) => fitBig(name, 'tag', format).size));
  const h = Math.round(size * (three ? 1.5 : 1.45));
  const top = 40 + titleLines * t.size * 1.02 + (three ? 60 : 110);
  const step = h + (three ? 14 : 12);
  const last = top + (tags.length - 1) * step + h;
  const bodyY = last + 120;
  const b = carouselText.tagsBody;
  const room = carouselFormats[format].content.h - bodyY;
  const bodyLines = Math.max(0, Math.min(b.lines, Math.floor(room / (b.size * b.lineHeight))));
  return { size, h, top, step, last, bodyY, bodyLines };
}
