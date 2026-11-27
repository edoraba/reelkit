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
} as const;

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
  if (!post.caption.trim().endsWith('?'))
    r.warn('caption-question', 'the caption does not end with a question');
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
