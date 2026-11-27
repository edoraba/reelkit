import { z } from 'zod';
import { PostId } from './post';

/**
 * carousel.json: a carousel post as a list of slides in the Manifesto direction (D-048, spec
 * docs/superpowers/specs/2026-11-27-carousels-design.md). Text is published Italian. The caps
 * here stop what can never fit a slide; `pipeline check` warns earlier on what reads badly.
 */

/** Cut-paper palette key (@reelkit/brand cutoutPalettes). */
export const CarouselPalette = z.enum(['blu', 'notte', 'azzurro', 'ghiaccio', 'viola', 'lavanda']);

/** A rubber stamp on the slide: green for a yes, red for a no. */
export const CarouselStamp = z.object({
  word: z.string().min(1).max(12),
  tone: z.enum(['ok', 'no']),
});
export type CarouselStamp = z.infer<typeof CarouselStamp>;

/** A giant word: short, so it stays a poster and not a headline. */
const Big = z.string().min(1).max(8);

const titled = {
  palette: CarouselPalette,
  title: z.string().min(1).max(60),
  /** The part of the title on the cut-paper label (D-028). */
  highlight: z.string().min(1).optional(),
};

export const CoverSlide = z.object({
  kind: z.literal('cover'),
  palette: CarouselPalette,
  /** The line above the giant word ("Autofattura:"). */
  lead: z.string().min(1).max(24),
  /** One giant word, or two set against each other ("SÌ", "NO?"). */
  big: z.union([Big, z.tuple([Big, Big])]),
  sub: z.string().min(1).max(60),
});

export const WordSlide = z.object({
  kind: z.literal('word'),
  ...titled,
  /** Small DM Mono line above the title (who invoices, which suppliers); one line, so at most 40. */
  overline: z.string().min(1).max(40).optional(),
  big: Big,
  body: z.string().min(1).max(140).optional(),
  stamp: CarouselStamp.optional(),
});

export const PointsSlide = z.object({
  kind: z.literal('points'),
  ...titled,
  points: z.array(z.string().min(1).max(40)).min(2).max(3),
  /** A giant office object bleeding off the top right, with a word in it. */
  object: z
    .object({ kind: z.literal('magnifier'), text: z.string().min(1).max(6).optional() })
    .optional(),
});

export const TagsSlide = z.object({
  kind: z.literal('tags'),
  ...titled,
  tags: z.array(z.string().min(1).max(14)).min(2).max(3),
  body: z.string().min(1).max(140).optional(),
  stamp: CarouselStamp.optional(),
});

export const CtaSlide = z.object({
  kind: z.literal('cta'),
  ...titled,
  /** The save or send line under refattura.it. */
  save: z.string().min(1).max(48).optional(),
});

export const CarouselSlide = z.discriminatedUnion('kind', [
  CoverSlide,
  WordSlide,
  PointsSlide,
  TagsSlide,
  CtaSlide,
]);
export type CarouselSlide = z.infer<typeof CarouselSlide>;
export type CoverSlide = z.infer<typeof CoverSlide>;
export type WordSlide = z.infer<typeof WordSlide>;
export type PointsSlide = z.infer<typeof PointsSlide>;
export type TagsSlide = z.infer<typeof TagsSlide>;
export type CtaSlide = z.infer<typeof CtaSlide>;
export type CarouselKind = CarouselSlide['kind'];

export const Carousel = z
  .object({
    postId: PostId,
    slides: z.array(CarouselSlide).min(4).max(10),
  })
  .superRefine((c, ctx) => {
    const last = c.slides.length - 1;
    c.slides.forEach((s, i) => {
      if (i === 0 && s.kind !== 'cover') {
        ctx.addIssue({
          code: 'custom',
          message: 'the first slide must be a cover',
          path: ['slides', i],
        });
      }
      if (i === last && s.kind !== 'cta') {
        ctx.addIssue({
          code: 'custom',
          message: 'the last slide must be a cta',
          path: ['slides', i],
        });
      }
      if (i !== 0 && s.kind === 'cover') {
        ctx.addIssue({
          code: 'custom',
          message: 'only the first slide is a cover',
          path: ['slides', i],
        });
      }
      if (i !== last && s.kind === 'cta') {
        ctx.addIssue({
          code: 'custom',
          message: 'only the last slide is a cta',
          path: ['slides', i],
        });
      }
      if ('highlight' in s && s.highlight && !s.title.includes(s.highlight)) {
        ctx.addIssue({
          code: 'custom',
          message: `highlight "${s.highlight}" is not in the title "${s.title}"`,
          path: ['slides', i, 'highlight'],
        });
      }
    });
  });
export type Carousel = z.infer<typeof Carousel>;
