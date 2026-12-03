import { readFileSync } from 'node:fs';
import { type Post, SUPPLIER_GUIDES, UNCOVERED_SUPPLIERS } from '@reelkit/schema';
import { STYLE_ERRORS, styleHits, type StyleBlock } from './style';

/**
 * Checks of the published text that reels and carousels share (D-038, D-048): the em dash, the
 * style rules of "Writing like a person" and "Selling without overselling", the caption, the
 * suppliers named and the sources. Each adds its findings through `Report`.
 */
export interface Report {
  error(code: string, message: string, beat?: string): void;
  warn(code: string, message: string, beat?: string): void;
}

export const COPY_RULES = {
  maxSourceAgeDays: 120,
  maxCaptionFirstLine: 125,
  /** Caption, sources line and hashtags together: the Instagram and TikTok limit. */
  maxPublishedText: 2200,
  /** The same on LinkedIn (LinkedIn post spec, Constraints). */
  maxLinkedInText: 3000,
  /** What LinkedIn's mobile feed shows before "...altro": the hook goes there. */
  maxLinkedInHook: 140,
  /** Hashtags: reels and carousels, and LinkedIn posts (generation.md). */
  hashtags: { min: 3, max: 5, maxLinkedIn: 3 },
} as const;

/**
 * The text a channel publishes (publishing spec, "Sources"): the caption, the sources line when
 * there is one, the hashtags when there are any. Redo composes the same with a per-channel
 * caption when it has one.
 */
export function publishedText(post: Post): string {
  return [
    post.caption,
    ...(post.sourceLine ? [post.sourceLine] : []),
    ...(post.hashtags.length > 0 ? [post.hashtags.join(' ')] : []),
  ].join('\n\n');
}

/**
 * The fields that depend on the format (LinkedIn post spec): the audience and the `recommend`
 * goal only on LinkedIn posts, the rubric on reels and carousels, 3 to 5 hashtags on reels and
 * carousels and at most 3 on LinkedIn.
 */
export function checkFormatFields(post: Post, r: Report): void {
  const h = COPY_RULES.hashtags;
  if (post.format === 'linkedin') {
    if (!post.audience) {
      r.error('audience-missing', 'a LinkedIn post needs `audience`: "commercialisti" or "pmi"');
    }
    if (post.hashtags.length > h.maxLinkedIn) {
      r.error(
        'hashtags-linkedin',
        `${post.hashtags.length} hashtags, at most ${h.maxLinkedIn} on LinkedIn`,
      );
    }
    return;
  }
  if (post.audience) {
    r.error('audience-not-linkedin', `\`audience\` is for LinkedIn posts, not a ${post.format}`);
  }
  if (post.goal === 'recommend') {
    r.error('goal-linkedin', `the goal "recommend" is for LinkedIn posts, not a ${post.format}`);
  }
  // An ad (D-059) has no rubric and no hashtags: the ads team writes the ad's text in Ads Manager.
  if (post.format === 'ad') {
    if (post.hashtags.length > 0) {
      r.error('hashtags-ad', 'an ad has no hashtags: the ads team writes the ad text');
    }
    return;
  }
  if (!post.rubric) r.error('rubric-missing', `a ${post.format} needs its \`rubric\``);
  if (post.hashtags.length < h.min || post.hashtags.length > h.max) {
    r.error('hashtags', `${post.hashtags.length} hashtags, keep ${h.min} to ${h.max}`);
  }
}

/**
 * The caption of a LinkedIn post: the published text within 3000 characters, the hook within
 * what the feed shows, the sources line. No closing question asked (a sincere one is fine).
 */
export function checkLinkedInCaption(post: Post, r: Report): void {
  const published = [...publishedText(post)].length;
  if (published > COPY_RULES.maxLinkedInText) {
    r.error(
      'caption-long',
      `caption, sources line and hashtags have ${published} characters, at most ${COPY_RULES.maxLinkedInText}`,
    );
  }
  const hook = /^.*?[.!?…](?=\s|$)/su.exec(post.caption.trim())?.[0] ?? post.caption.trim();
  const first = hook.split('\n')[0]!;
  if ([...first].length > COPY_RULES.maxLinkedInHook) {
    r.warn(
      'linkedin-hook',
      `the first sentence has ${[...first].length} characters, LinkedIn shows about ${COPY_RULES.maxLinkedInHook} before "...altro": move the hook up`,
    );
  }
  if (post.sources.length > 0 && !post.sourceLine) {
    r.warn('source-line-missing', 'the post has sources and no sourceLine to publish them');
  }
}

const EM_DASH = String.fromCharCode(0x2014);

export const days = (from: string, to: string) =>
  (new Date(to).getTime() - new Date(from).getTime()) / 86_400_000;

/** The em dash in any of the files Claude Code writes for the post. */
export function checkEmDash(files: readonly string[], r: Report): void {
  for (const file of files) {
    if (readFileSync(file, 'utf8').includes(EM_DASH)) {
      r.error('em-dash', `${file.split(/[\\/]/).pop()} contains the em dash`);
    }
  }
}

/** Style hits: errors for the rules in STYLE_ERRORS, warnings for the others. */
export function checkStyle(blocks: readonly StyleBlock[], r: Report): void {
  for (const h of styleHits(blocks)) {
    const msg = `${h.where}: "${h.text}"`;
    // "beat b03" (reels) and "slide s3" (carousels) name where the finding is.
    const beat = /^(?:beat|slide) (\S+)/.exec(h.where)?.[1];
    if (STYLE_ERRORS.includes(h.rule)) r.error(`style-${h.rule}`, msg, beat);
    else r.warn(`style-${h.rule}`, msg, beat);
  }
}

/** The caption: a first line that fits the preview, a closing question. */
export function checkCaption(post: Post, r: Report): void {
  const firstLine = post.caption.split('\n')[0] ?? '';
  if (firstLine.length > COPY_RULES.maxCaptionFirstLine) {
    r.warn(
      'caption-first-line',
      `the caption's first line has ${firstLine.length} characters, at most ${COPY_RULES.maxCaptionFirstLine}`,
    );
  }
  // An ad's caption is a proposed primary text (D-059), not an Instagram caption.
  if (post.format !== 'ad' && !post.caption.trim().endsWith('?'))
    r.warn('caption-question', 'the caption does not end with a question');
  const published = [...publishedText(post)].length;
  if (published > COPY_RULES.maxPublishedText) {
    r.error(
      'caption-long',
      `caption, sources line and hashtags have ${published} characters, at most ${COPY_RULES.maxPublishedText}`,
    );
  }
  if (post.sources.length > 0 && !post.sourceLine) {
    r.warn('source-line-missing', 'the post has sources and no sourceLine to publish them');
  }
  if (post.sourceLine?.includes('http')) {
    r.warn(
      'source-line-url',
      'the sources line has a link, which is not clickable in a caption: name the source instead',
    );
  }
}

/** Suppliers: only those Refattura's guides say need an autofattura. */
export function checkSuppliers(copy: string, r: Report): void {
  const named = (name: string) =>
    new RegExp(
      `(?<![\\p{L}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`,
      'iu',
    ).test(copy);
  for (const s of SUPPLIER_GUIDES.suppliers) {
    const said = [s.name, ...s.aliases].find(named);
    if (!said || s.treatment === 'reverse-charge') continue;
    r.warn(
      'supplier',
      s.treatment === 'dipende'
        ? `"${said}": Refattura's guide says it depends on the invoicing entity`
        : `"${said}": invoices with Italian VAT, no autofattura (Refattura's guide)`,
    );
  }
  for (const name of UNCOVERED_SUPPLIERS.filter(named)) {
    r.warn(
      'supplier',
      `"${name}": not covered by Refattura's supplier guides, check who invoices it`,
    );
  }
}

/** Sources behind the regulatory statements, checked recently enough before publication. */
export function checkSources(post: Post, r: Report): void {
  if (post.sources.length === 0) r.error('sources', 'no official source in post.json');
  for (const s of post.sources) {
    const age = days(s.checked, post.date);
    if (age > COPY_RULES.maxSourceAgeDays) {
      r.error(
        'sources',
        `"${s.title}" checked ${Math.round(age)} days before publication, at most ${COPY_RULES.maxSourceAgeDays}`,
      );
    }
  }
}

/** Jargon of the forms and the plain words to say instead (generation.md, "Language for everyone"). */
const JARGON: ReadonlyArray<{ re: RegExp; say: string }> = [
  {
    re: /\bintegr(?:a|o|i|ano|are|ata|ate|azione|azioni|ando)\b/i,
    say: '"aggiungi tu l\'IVA" or "fai l\'autofattura"',
  },
  { re: /\breverse charge\b|\binversione contabile\b/i, say: 'nothing, or "l\'IVA la paghi tu"' },
  { re: /\bSdI\b/, say: '"all\'Agenzia delle Entrate"' },
  { re: /\bbeni\b/i, say: '"merce"' },
  { re: /\bimponibile\b/i, say: '"importo"' },
  { re: /\bdetra(?:e|rre|rla|zione|ibile)\b/i, say: '"recuperare"' },
  {
    re: /\bstabilit[oa] in Italia\b|\bstabile organizzazione\b/i,
    say: '"azienda estera senza sede in Italia"',
  },
  { re: /\b(?:cedente|cessionario|prestatore|committente)\b/i, say: '"fornitore" or "tu"' },
  { re: /\besterometro\b/i, say: '"autofattura" (the esterometro is gone since 2022)' },
];

/** Texts people meet first: a TD code there must come with the word autofattura. */
const LEADS = /^(?:beat b01|cover|slide s1|caption 1)$/;

/**
 * Language for everyone (Edoardo, 2026-11-27): warnings for the jargon of the forms, and for a
 * TD code without "autofattura" where people meet the post first (hook, cover, first slide,
 * caption's first line).
 */
export function checkPlainLanguage(blocks: readonly StyleBlock[], r: Report): void {
  for (const b of blocks) {
    const beat = /^(?:beat|slide) (\S+)/.exec(b.where)?.[1];
    for (const j of JARGON) {
      const hit = j.re.exec(b.text)?.[0];
      if (hit) r.warn('jargon', `${b.where}: "${hit}" is a word of the forms, say ${j.say}`, beat);
    }
    if (LEADS.test(b.where) && /\bTD ?1[6-9]\b/.test(b.text) && !/autofattur/i.test(b.text)) {
      r.warn(
        'td-code-alone',
        `${b.where}: "${b.text}" names a TD code without "autofattura": say what it is first`,
        beat,
      );
    }
  }
}
