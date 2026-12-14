import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { Post } from '@reelkit/schema';
import { contentDir } from '../paths';
import { loadLinkedIn, slidesOf, slideTexts } from '../post/linkedin';
import { loadPostJson } from '../post/post';
import type { Finding } from './check';

/**
 * Never two near-identical LinkedIn posts (Edoardo, 2026-11-30: "Sempre solo post unici
 * pensati", LinkedIn post spec, `linkedin-duplicate`): every LinkedIn post against every other,
 * on the creative and on the caption separately, as word 3-grams with the Jaccard similarity.
 * A different caption does not save the same image, and the same media twice always fails.
 */

/**
 * Thresholds, set on the LinkedIn lab (log of the LinkedIn post plan): the old comparison pair,
 * the one Edoardo refused (commit df8f570), scores 0.78 on the creative; every pair of the
 * current lab at most 0.06 on the creative and 0.04 on the caption. A caption reworded in a few
 * words keeps well over half of its 3-grams.
 */
export const DUPLICATE = { creative: 0.3, caption: 0.3 } as const;

/**
 * Word 3-grams of the texts read in order as one text (so a list of suppliers' names counts
 * too), lowercased, words as runs of letters and digits.
 */
export function grams(texts: readonly string[]): Set<string> {
  const words =
    texts
      .join(' ')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? [];
  const out = new Set<string>();
  for (let i = 0; i + 2 < words.length; i++) out.add(`${words[i]} ${words[i + 1]} ${words[i + 2]}`);
  return out;
}

/** Shared grams over all grams; 0 when both are empty. */
export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let shared = 0;
  for (const g of a) if (b.has(g)) shared++;
  return shared / (a.size + b.size - shared);
}

const captionOf = (post: Post) => grams([post.caption, post.title]);

interface Seen {
  id: string;
  post: Post;
  creative: Set<string>;
  reuse?: string;
}

/** A LinkedIn post as the comparison sees it; null when its files do not load. */
function seen(id: string): Seen | null {
  try {
    const { post, linkedin } = loadLinkedIn(id);
    return {
      id,
      post,
      creative: grams(slidesOf(linkedin).flatMap((s) => slideTexts(s).map((t) => t.text))),
      ...(linkedin && 'reuse' in linkedin
        ? { reuse: `${linkedin.reuse.post} ${linkedin.reuse.media}` }
        : {}),
    };
  } catch {
    return null;
  }
}

/** The other LinkedIn posts of <content>/posts/. */
function otherLinkedInPosts(id: string): Seen[] {
  const dir = path.join(contentDir, 'posts');
  return readdirSync(dir)
    .filter((other) => other !== id && existsSync(path.join(dir, other, 'post.json')))
    .filter((other) => {
      try {
        return loadPostJson(other).format === 'linkedin';
      } catch {
        return false;
      }
    })
    .map(seen)
    .filter((x): x is Seen => x !== null);
}

const round = (x: number) => x.toFixed(2);

/** `linkedin-duplicate` errors of a LinkedIn post (whose own files already loaded). */
export function linkedinDuplicates(id: string): Finding[] {
  const me = seen(id);
  if (!me) return [];
  const out: Finding[] = [];
  const fail = (message: string) =>
    out.push({
      level: 'error',
      code: 'linkedin-duplicate',
      message: `${message}: write a new angle, never a rewording (generation.md, "LinkedIn posts")`,
    });
  const caption = captionOf(me.post);
  for (const other of otherLinkedInPosts(id)) {
    const creative = jaccard(me.creative, other.creative);
    if (creative > DUPLICATE.creative) {
      fail(
        `nearly the same image as ${other.id} (similarity ${round(creative)}, at most ${DUPLICATE.creative})`,
      );
    }
    const text = jaccard(caption, captionOf(other.post));
    if (text > DUPLICATE.caption) {
      fail(
        `nearly the same text as ${other.id} (similarity ${round(text)}, at most ${DUPLICATE.caption})`,
      );
    }
    if (me.reuse && me.reuse === other.reuse) {
      fail(`publishes the same media as ${other.id} (${me.reuse})`);
    }
  }
  // A LinkedIn post is never the caption of the post it reuses, pasted over.
  if (me.reuse) {
    const source = me.reuse.split(' ')[0]!;
    try {
      const reused = loadPostJson(source);
      const text = jaccard(caption, captionOf(reused));
      if (text > DUPLICATE.caption) {
        fail(
          `nearly the same text as the ${reused.format} it reuses, ${source} (similarity ${round(text)}, at most ${DUPLICATE.caption})`,
        );
      }
    } catch {
      // A missing reused post is `reuse-stale`'s finding.
    }
  }
  return out;
}
