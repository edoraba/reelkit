import { existsSync } from 'node:fs';
import {
  carouselFormats,
  cutoutPalette,
  fitBig,
  layerColors,
  carouselText,
  tagsLayout,
  templateTitle,
  unknownGlyphs,
  widestLine,
  wrapTitle,
  type BigSlot,
  type CarouselFormat,
} from '@reelkit/brand';
import { wordsOf, type CarouselSlide } from '@reelkit/schema';
import { CAROUSEL_FORMATS, loadCarousel, staleCarouselRender } from '../post/carousel';
import { loadPostJson, postPaths } from '../post/post';
import type { Finding } from './check';
import {
  checkCaption,
  checkEmDash,
  checkFormatFields,
  checkSources,
  checkPlainLanguage,
  checkStyle,
  checkSuppliers,
  type Report,
} from './copy';
import type { StyleBlock } from './style';

/** Warnings of a carousel (spec section 6); the schema caps stop what can never fit. */
export const CAROUSEL_RULES = {
  maxTitleChars: 40,
  maxBodyChars: 90,
  maxSlideWords: 30,
} as const;

/** The published text of a slide; short labels are not sentences (no verdict-closer rule). */
function slideBlocks(s: CarouselSlide, where: string): StyleBlock[] {
  const label = (text: string | undefined): StyleBlock[] =>
    text ? [{ where, text, allow: ['punch'] }] : [];
  const prose = (text: string | undefined): StyleBlock[] => (text ? [{ where, text }] : []);
  switch (s.kind) {
    case 'cover':
      return [...prose(s.lead), ...prose(s.sub), ...[s.big].flat().flatMap(label)];
    case 'word':
      return [...prose(s.title), ...label(s.big), ...prose(s.body), ...label(s.stamp?.word)];
    case 'points':
      return [...prose(s.title), ...s.points.flatMap(label), ...label(s.object?.text)];
    case 'tags':
      return [
        ...prose(s.title),
        ...s.tags.flatMap(label),
        ...prose(s.body),
        ...label(s.stamp?.word),
      ];
    case 'cta':
      return [...prose(s.title), ...prose(s.save)];
  }
}

/** Giant words of a slide with their slot. */
function bigWords(s: CarouselSlide): Array<[string, BigSlot]> {
  if (s.kind === 'cover') {
    return typeof s.big === 'string'
      ? [[s.big, 'cover-one']]
      : [
          [s.big[0], 'cover-a'],
          [s.big[1], 'cover-b'],
        ];
  }
  if (s.kind === 'word') return [[s.big, 'word']];
  if (s.kind === 'tags') return s.tags.map((t) => [t, 'tag'] as [string, BigSlot]);
  return [];
}

/** Title of a slide as its template draws it (the cover's title is its lead line). */
const titleOf = (s: CarouselSlide) =>
  s.kind === 'cover' ? { text: s.lead, keep: undefined } : { text: s.title, keep: s.highlight };

/**
 * The text blocks of a slide besides its title, broken as the template breaks them, with the
 * lines each has room for (`carouselText`, `tagsLayout` in @reelkit/brand).
 */
function textBlocks(
  s: CarouselSlide,
  format: CarouselFormat,
): Array<{ name: string; lines: number; room: number; wide: boolean }> {
  const cw = carouselFormats[format].content.w;
  const block = (
    name: string,
    text: string,
    rule: { size: number; width: number },
    room: number,
  ) => {
    const lines = wrapTitle(text, rule.size, cw * rule.width);
    return {
      name,
      lines: lines.length,
      room,
      wide: widestLine(lines, rule.size) > cw * rule.width,
    };
  };
  switch (s.kind) {
    case 'cover':
      return [block('sub', s.sub, carouselText.coverSub, carouselText.coverSub.lines)];
    case 'word':
      return s.body
        ? [block('body', s.body, carouselText.wordBody, carouselText.wordBody.lines)]
        : [];
    case 'points':
      return s.points.map((point, i) =>
        block(`point ${i + 1}`, point, carouselText.point, carouselText.point.lines),
      );
    case 'tags': {
      if (!s.body) return [];
      const title = templateTitle.tags;
      const titleLines = wrapTitle(s.title, title.size, cw * title.width, s.highlight).length;
      const room = tagsLayout(s.tags, titleLines, format).bodyLines;
      return [block('body', s.body, carouselText.tagsBody, room)];
    }
    case 'cta':
      return [];
  }
}

/** Self-review of a carousel post: errors and warnings, as checkPost does for reels. */
export async function checkCarousel(id: string): Promise<Finding[]> {
  const out: Finding[] = [];
  const r: Report = {
    error: (code, message, beat) =>
      out.push({ level: 'error', code, message, ...(beat ? { beat } : {}) }),
    warn: (code, message, beat) =>
      out.push({ level: 'warning', code, message, ...(beat ? { beat } : {}) }),
  };
  const p = postPaths(id);
  const post = loadPostJson(id);
  checkEmDash(existsSync(p.carousel) ? [p.post, p.carousel] : [p.post], r);
  checkFormatFields(post, r);
  checkCaption(post, r);
  checkSources(post, r);
  let slides: CarouselSlide[];
  try {
    slides = loadCarousel(id).carousel.slides;
  } catch (err) {
    // A schema error (Zod) carries its issues: one line per issue, with the field.
    const issues = (err as { issues?: Array<{ path: PropertyKey[]; message: string }> }).issues;
    const message = Array.isArray(issues)
      ? issues.map((i) => `${i.path.map(String).join('.')}: ${i.message}`).join('; ')
      : err instanceof Error
        ? err.message
        : String(err);
    r.error('carousel-schema', message);
    return out;
  }

  const blocks: StyleBlock[] = [
    ...slides.flatMap((s, i) => slideBlocks(s, `slide s${i + 1}`)),
    ...post.caption.split(/\n\s*\n/).map((text, i) => ({ where: `caption ${i + 1}`, text })),
    ...(post.sourceLine ? [{ where: 'source line', text: post.sourceLine }] : []),
    { where: 'title', text: post.title },
  ];
  checkStyle(blocks, r);
  checkPlainLanguage(blocks, r);
  checkSuppliers(
    [
      ...blocks.filter((b) => b.where.startsWith('slide')).map((b) => b.text),
      post.caption,
      post.sourceLine ?? '',
      post.title,
    ].join('\n'),
    r,
  );

  slides.forEach((s, i) => {
    const at = `s${i + 1}`;
    const unknown = unknownGlyphs(
      slideBlocks(s, at)
        .map((b) => b.text)
        .join(' '),
    );
    if (unknown.length > 0) {
      r.warn(
        'glyph-unknown',
        `${unknown.join(' ')} not in the headline font's width table, measured as its widest glyph: add it to packages/brand/scripts/glyph-widths.ts and run \`pnpm brand:glyphs\``,
        at,
      );
    }
    const pal = cutoutPalette(s.palette);
    const prev = i > 0 ? slides[i - 1] : undefined;
    if (prev && prev.palette === s.palette) {
      r.error('palette-repeat', `two slides in a row on ${pal.name}`, at);
    } else if (prev && cutoutPalette(prev.palette).tone === pal.tone) {
      r.warn(
        'palette-tone',
        `two ${pal.tone} palettes in a row (${cutoutPalette(prev.palette).name}, ${pal.name})`,
        at,
      );
    }
    for (const format of CAROUSEL_FORMATS) {
      for (const [word, slot] of bigWords(s)) {
        const fit = fitBig(word, slot, format);
        if (!fit.fits) {
          r.error(
            'big-too-long',
            `"${word}" fits only at ${fit.size} px on ${format}: too long for a giant word, pick a shorter one`,
            at,
          );
        }
      }
      const t = templateTitle[s.kind];
      const { text, keep } = titleOf(s);
      const width = carouselFormats[format as CarouselFormat].content.w;
      const lines = wrapTitle(text, t.size, width * t.width, keep);
      if (lines.length > t.lines) {
        r.error(
          'title-lines',
          `"${text}" takes ${lines.length} lines on ${format}, the ${s.kind} slide has room for ${t.lines}: shorten it`,
          at,
        );
      }
      // A single word longer than the line runs past its box: wrapTitle never breaks a word.
      if (widestLine(lines, t.size) > width * t.width) {
        r.error(
          'title-wide',
          `a line of "${text}" is wider than the ${s.kind} title box on ${format}: use shorter words`,
          at,
        );
      }
      for (const block of textBlocks(s, format)) {
        if (block.lines > block.room) {
          r.error(
            'text-lines',
            `the ${block.name} takes ${block.lines} lines on ${format}, the ${s.kind} slide has room for ${block.room}: shorten it`,
            at,
          );
        }
        if (block.wide) {
          r.error(
            'text-wide',
            `a word of the ${block.name} is wider than its box on ${format}`,
            at,
          );
        }
      }
    }
    if (s.kind === 'cover' && typeof s.big !== 'string') {
      const first = layerColors(pal, 3) ?? layerColors(pal, 2);
      const second =
        first && (layerColors(pal, 3, [first[0]!]) ?? layerColors(pal, 2, [first[0]!]));
      if (!second) {
        r.error(
          'cover-pair-colors',
          `${pal.name} has no second color set for a pair of giant words: use another palette or one word`,
          at,
        );
      }
    }
    if (s.kind !== 'cover' && s.title.length > CAROUSEL_RULES.maxTitleChars) {
      r.warn(
        'title-long',
        `${s.title.length} characters of title, keep it within ${CAROUSEL_RULES.maxTitleChars}`,
        at,
      );
    }
    const body = 'body' in s ? s.body : undefined;
    if (body && body.length > CAROUSEL_RULES.maxBodyChars) {
      r.warn(
        'body-long',
        `${body.length} characters of body, keep it within ${CAROUSEL_RULES.maxBodyChars}`,
        at,
      );
    }
    const words = slideBlocks(s, at).flatMap((b) => wordsOf(b.text)).length;
    if (words > CAROUSEL_RULES.maxSlideWords) {
      r.warn(
        'slide-words',
        `${words} words on the slide, keep it within ${CAROUSEL_RULES.maxSlideWords}`,
        at,
      );
    }
  });

  // As for reels: the slides on record are the ones made from this carousel.json.
  const stale = staleCarouselRender(id);
  if (stale === 'linkedin') {
    r.warn(
      'render-stale',
      `out/linkedin.pdf is missing or older than carousel.json, run \`pipeline carousel ${id} --only linkedin\``,
    );
  } else if (stale !== null) {
    r.warn(
      'render-stale',
      `the ${stale} slides are missing or older than carousel.json, run \`pipeline carousel\``,
    );
  }
  return out;
}
