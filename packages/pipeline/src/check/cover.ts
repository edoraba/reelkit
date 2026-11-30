import { existsSync } from 'node:fs';
import { coverLayout, coverTitleLines, unknownGlyphs, widestLine } from '@reelkit/brand';
import { wordsOf, type Post, type Script } from '@reelkit/schema';
import { coverCard, staleCover } from '../post/cover';
import { postPaths } from '../post/post';
import type { Report } from './copy';
import type { StyleBlock } from './style';

/**
 * Checks of a reel's cover (spec docs/superpowers/specs/2026-11-27-reel-covers-design.md): the
 * `cover` block, its title measured as the Cover still draws it, the card, and the freshness of
 * out/cover.jpg and of the published copy out/publish.mp4 (publishing spec). Returns the cover's
 * text as style blocks for the shared copy check.
 */
export function checkCover(id: string, post: Post, script: Script, r: Report): StyleBlock[] {
  const cover = post.cover;
  if (!cover) {
    r.error(
      'cover-missing',
      'no cover block in post.json: write its title and highlight (guidelines/generation.md, "Cover")',
    );
    return [];
  }
  const { title, highlight } = cover;
  const words = wordsOf(title).length;
  if (words > coverLayout.maxWords) {
    r.error(
      'cover-title-words',
      `"${title}" has ${words} words, a cover title has at most ${coverLayout.maxWords}`,
    );
  }
  const lines = coverTitleLines(title, highlight);
  if (lines.length > coverLayout.titleLines) {
    r.error(
      'cover-title-lines',
      `"${title}" takes ${lines.length} lines on the cover, it has room for ${coverLayout.titleLines}: shorten it`,
    );
  }
  // A single word longer than the line runs past the cover: wrapTitle never breaks a word.
  if (widestLine(lines, coverLayout.titleSize) > coverLayout.titleWidth) {
    r.error('cover-title-wide', `a line of "${title}" is wider than the cover: use shorter words`);
  }
  if (!title.includes(highlight)) {
    r.error('cover-highlight', `the highlight "${highlight}" is not in the cover title "${title}"`);
  }
  if ([...title].length > coverLayout.maxChars) {
    r.warn(
      'cover-title-long',
      `"${title}" has ${[...title].length} characters, a cover reads best within ${coverLayout.maxChars}`,
    );
  }
  const unknown = unknownGlyphs(title);
  if (unknown.length > 0) {
    r.warn(
      'glyph-unknown',
      `${unknown.join(' ')} of the cover title not in the headline font's width table, measured as its widest glyph: add it to packages/brand/scripts/glyph-widths.ts and run \`pnpm brand:glyphs\``,
    );
  }
  const card = coverCard(script, cover);
  if ('error' in card) r.error('cover-scene', card.error);
  else {
    const stale = staleCover(id);
    if (stale === 'cover.jpg') {
      r.warn(
        'cover-stale',
        `out/cover.jpg is missing or older than its inputs, run \`pipeline cover ${id}\``,
      );
    } else if (stale === 'publish.mp4') {
      const missing = !existsSync(postPaths(id).publish);
      r.error(
        missing ? 'publish-missing' : 'publish-stale',
        `out/publish.mp4 ${missing ? 'is missing' : 'was made from another reel, cover or number of cover frames'}, run \`pipeline cover ${id}\``,
      );
    }
  }
  return [
    { where: 'cover', text: title },
    ...(cover.stamp
      ? [{ where: 'cover stamp', text: cover.stamp.word, allow: ['punch' as const] }]
      : []),
  ];
}
