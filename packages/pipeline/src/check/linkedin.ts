import { existsSync } from 'node:fs';
import type { LinkedIn, LinkedInReuse } from '@reelkit/schema';
import { staleCarouselRender } from '../post/carousel';
import { staleCover } from '../post/cover';
import {
  loadLinkedIn,
  slidesOf,
  slideTexts,
  staleLinkedInRender,
  type SlideText,
} from '../post/linkedin';
import { loadPostJson, postPaths } from '../post/post';
import { staleRender, type Finding } from './check';
import {
  checkEmDash,
  checkFormatFields,
  checkLinkedInCaption,
  checkPlainLanguage,
  checkSources,
  checkStyle,
  checkSuppliers,
  type Report,
} from './copy';
import { linkedinDuplicates } from './duplicate';
import type { StyleBlock } from './style';

/**
 * Self-review of a LinkedIn post (LinkedIn post spec, "Checks"): the copy rules on every
 * published text, plain language only for the PMI (commercialisti use the words of the forms,
 * D-056), the LinkedIn limits, examples said to be examples, fresh media of its own or reused,
 * and never a near duplicate of another LinkedIn post.
 */

/** Templates that show amounts, dates or an invoice: examples, never unsourced statistics. */
const EXAMPLE_TEMPLATES = new Set(['numero', 'caso', 'prodotto']);

/** A schema error (Zod) as one line per issue, with the field. */
function schemaMessage(err: unknown): string {
  const issues = (err as { issues?: Array<{ path: PropertyKey[]; message: string }> }).issues;
  if (Array.isArray(issues)) {
    return issues.map((i) => `${i.path.map(String).join('.')}: ${i.message}`).join('; ');
  }
  return err instanceof Error ? err.message : String(err);
}

/** Why the reused media cannot be published, with the command that fixes it, or null. */
function reuseProblem({ post: source, media }: LinkedInReuse['reuse']): string | null {
  if (!existsSync(postPaths(source).post)) return `${source} does not exist in <content>/posts`;
  const format = loadPostJson(source).format;
  const what = format === 'linkedin' ? 'LinkedIn post' : format;
  if (media === 'video' && format !== 'reel') {
    return `${source} is a ${what}: only a reel has a video to reuse`;
  }
  if (media === 'document' && format !== 'carousel') {
    return `${source} is a ${what}: only a carousel has a document to reuse`;
  }
  if (format === 'reel') {
    const stale = staleRender(source);
    if (stale)
      return `the reel ${source} is not rendered from its inputs, run \`pipeline render ${source}\``;
    const cover = staleCover(source);
    if (cover)
      return `out/${cover} of ${source} is missing or stale, run \`pipeline cover ${source}\``;
    return null;
  }
  const stale = staleCarouselRender(source);
  if (stale === 'linkedin') {
    return `out/linkedin.pdf of ${source} is missing or stale, run \`pipeline carousel ${source} --only linkedin\``;
  }
  if (stale)
    return `the ${stale} slides of ${source} are stale, run \`pipeline carousel ${source}\``;
  return null;
}

export async function checkLinkedIn(id: string): Promise<Finding[]> {
  const out: Finding[] = [];
  const r: Report = {
    error: (code, message, beat) =>
      out.push({ level: 'error', code, message, ...(beat ? { beat } : {}) }),
    warn: (code, message, beat) =>
      out.push({ level: 'warning', code, message, ...(beat ? { beat } : {}) }),
  };
  const p = postPaths(id);
  const post = loadPostJson(id);
  checkEmDash(existsSync(p.linkedin) ? [p.post, p.linkedin] : [p.post], r);
  checkFormatFields(post, r);
  checkLinkedInCaption(post, r);
  checkSources(post, r);
  let linkedin: LinkedIn | null;
  try {
    linkedin = loadLinkedIn(id).linkedin;
  } catch (err) {
    r.error('linkedin-schema', schemaMessage(err));
    return out;
  }

  const slides = slidesOf(linkedin);
  const texts: Array<SlideText & { at: string }> = slides.flatMap((s, i) =>
    slideTexts(s).map((t) => ({ ...t, at: `s${i + 1}` })),
  );
  const blocks: StyleBlock[] = [
    // Short labels (a code, a supplier's name, a date) are not sentences.
    ...texts.map((t) => ({
      where: `slide ${t.at}`,
      text: t.text,
      ...(t.label ? { allow: ['punch' as const] } : {}),
    })),
    ...post.caption.split(/\n\s*\n/).map((text, i) => ({ where: `caption ${i + 1}`, text })),
    ...(post.sourceLine ? [{ where: 'source line', text: post.sourceLine }] : []),
    { where: 'title', text: post.title },
  ];
  checkStyle(blocks, r);
  // The words of the forms are the commercialisti's own words (D-056).
  if (post.audience === 'pmi') checkPlainLanguage(blocks, r);
  checkSuppliers(blocks.map((b) => b.text).join('\n'), r);

  const examples = slides.filter((s) => EXAMPLE_TEMPLATES.has(s.template));
  if (examples.length > 0) {
    const said = [...texts.map((t) => t.text), post.caption, post.sourceLine ?? ''].some((t) =>
      /esempi/i.test(t),
    );
    if (!said) {
      r.warn(
        'example-unmarked',
        `the ${[...new Set(examples.map((s) => s.template))].join(', ')} image shows amounts, dates or an invoice: say they are an example in a slide, the caption or the sources line ("Esempio...", "L'importo è un esempio")`,
      );
    }
  }

  if (linkedin && 'reuse' in linkedin) {
    // A reused post being edited (an invalid post.json or carousel.json) is a finding, not a crash.
    let problem: string | null;
    try {
      problem = reuseProblem(linkedin.reuse);
    } catch (err) {
      problem = `${linkedin.reuse.post} does not load: ${schemaMessage(err)}`;
    }
    if (problem) r.error('reuse-stale', problem);
  }
  const stale = staleLinkedInRender(id);
  if (stale === 'leftover') {
    r.error(
      'render-stale',
      `out/ still holds the images, PDF or record of an earlier creative, which could be handed over: run \`pipeline linkedin ${id}\` to remove them`,
    );
  } else if (stale === 'pdf') {
    r.error(
      'render-stale',
      `out/linkedin.pdf is missing or older than linkedin.json or the title, run \`pipeline linkedin ${id}\``,
    );
  } else if (stale) {
    r.error(
      'render-stale',
      `the images are missing or older than linkedin.json, run \`pipeline linkedin ${id}\``,
    );
  }
  out.push(...linkedinDuplicates(id));
  return out;
}
