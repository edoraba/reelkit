import { wrapTitle } from './carousel';
import { cutoutPalette, type CutoutPaletteKey } from './cutout';

/**
 * Layout of a reel cover (spec docs/superpowers/specs/2026-11-27-reel-covers-design.md), shared
 * by the Cover composition and the check: the title, its size and room, and the word limits.
 */
export const coverLayout = {
  x: 80,
  titleTop: 310,
  titleSize: 104,
  titleWidth: 920,
  titleLines: 3,
  maxWords: 6,
  maxChars: 30,
} as const;

/**
 * Frames of the published reel replaced by its cover (D-053, spec
 * docs/superpowers/specs/2026-11-30-publishing-design.md): Buffer Free cannot set a cover, so
 * Instagram and TikTok take the first frame. As few as possible (Edoardo); 3 if a platform does
 * not show the cover with 1.
 */
export const COVER_FRAMES = 1;

/** The cover title broken into the lines the composition draws. */
export function coverTitleLines(title: string, highlight?: string): string[] {
  return wrapTitle(title, coverLayout.titleSize, coverLayout.titleWidth, highlight);
}

/** A post in the profile grid: its id and its dominant palette. */
export interface GridPost {
  id: string;
  palette: CutoutPaletteKey;
}

/**
 * The profile grid rules of guidelines/strategy.md, on the sequence of posts (Instagram shifts
 * the rows by one with every new post, so the rows as drawn prove nothing): three consecutive
 * posts with a palette twice; three consecutive posts all light or all dark; two posts three
 * apart (vertical neighbours) with the same palette. The same in either order.
 */
export function gridFindings(posts: readonly GridPost[]): string[] {
  const out: string[] = [];
  const tone = (p: GridPost) => cutoutPalette(p.palette).tone;
  for (let i = 0; i + 2 < posts.length; i++) {
    const w = posts.slice(i, i + 3);
    const ids = w.map((p) => p.id).join(', ');
    if (new Set(w.map((p) => p.palette)).size < 3) {
      out.push(`${ids}: a palette twice in three consecutive posts`);
    }
    if (new Set(w.map(tone)).size === 1) {
      out.push(`${ids}: three ${tone(w[0]!)} covers in a row`);
    }
  }
  for (let i = 0; i + 3 < posts.length; i++) {
    const [a, b] = [posts[i]!, posts[i + 3]!];
    if (a.palette === b.palette) {
      out.push(`${a.id}, ${b.id}: the same palette one above the other`);
    }
  }
  return out;
}
