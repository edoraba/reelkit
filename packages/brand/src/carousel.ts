import { contrast } from './color';
import { paper, visibleOn, type CutoutPalette } from './cutout';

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
