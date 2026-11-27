import glyphs from './glyph-widths.json';

/**
 * Width of a word in the headline font (Sour Gummy 800 with the Shantell Sans digits, D-024,
 * D-037), from the advance widths read once by `pnpm brand:glyphs`. Kerning is left out, so a
 * caller that fits a word into a box multiplies by GLYPH_SAFETY. The video and the checks use
 * the same numbers: a word the check accepts is a word the slide can hold.
 */
const WIDTHS: Record<string, number> = glyphs.widths;
/** A character missing from the table is measured as the widest one: never too narrow. */
const FALLBACK = Math.max(...Object.values(WIDTHS));

/** Margin for kerning and the boiling cut edge when a word must fit a box. */
export const GLYPH_SAFETY = 1.04;

/** Width in px of `text` set in the headline font at `size` px. */
export function headlineWidth(text: string, size: number): number {
  let em = 0;
  for (const ch of text) em += WIDTHS[ch] ?? FALLBACK;
  return em * size;
}

/** Characters of `text` missing from the width table, once each, in order of appearance. */
export function unknownGlyphs(text: string): string[] {
  return [...new Set([...text].filter((ch) => WIDTHS[ch] === undefined && !/\s/.test(ch)))];
}
