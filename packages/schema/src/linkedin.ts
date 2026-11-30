import { z } from 'zod';
import { PostId } from './post';

/**
 * linkedin.json: the creative of a LinkedIn post (spec
 * docs/superpowers/specs/2026-11-30-linkedin-post-design.md, D-056), in the six templates of the
 * sober LinkedIn system, or the reuse of another post's media. Text is published Italian. The
 * caps stop what can never fit a 1080x1350 image (set from the lab's longest texts with some
 * margin); the render's overflow check stops the rest.
 */

/** The four flat grounds of the sober system (guidelines/brand.md, "LinkedIn"). */
export const LinkedInBg = z.enum(['light', 'grey', 'ink', 'navy']);
export type LinkedInBg = z.infer<typeof LinkedInBg>;

/**
 * A supplier: its logo from Simple Icons when `icon` names one the composition maps, else its
 * name or initial on a plain tile (AWS, OpenAI and Microsoft have no logo there).
 */
export const LinkedInBrand = z.strictObject({
  name: z.string().min(1).max(24),
  icon: z.enum(['meta', 'figma', 'google', 'stripe', 'notion']).optional(),
});
export type LinkedInBrand = z.infer<typeof LinkedInBrand>;

const Brands = z.array(LinkedInBrand).min(1).max(4);

const titled = {
  bg: LinkedInBg,
  title: z.string().min(1).max(80),
  /** The part of the title on the flat pill (checked to be in the title). */
  highlight: z.string().min(1).optional(),
};

/**
 * The labels the template prints under the split bar (published Italian): they are checked with
 * the slide's own texts.
 */
export const SPLIT_LABELS = {
  base: 'Fattura del fornitore',
  vat: (rate: number) => `IVA ${rate}% che aggiungi`,
} as const;

/** Il numero: a big number with a timeline of two dates or a bar of amount and VAT. */
export const NumeroSlide = z
  .strictObject({
    template: z.literal('numero'),
    ...titled,
    big: z.string().min(1).max(4),
    unit: z.string().min(1).max(30),
    timeline: z
      .tuple([
        z.strictObject({ date: z.string().min(1).max(20), label: z.string().min(1).max(40) }),
        z.strictObject({ date: z.string().min(1).max(20), label: z.string().min(1).max(40) }),
      ])
      .optional(),
    split: z
      .strictObject({
        base: z.string().min(1).max(14),
        vat: z.string().min(1).max(14),
        /** The VAT's share of the bar. */
        share: z.number().min(0.05).max(0.95),
        /** The Italian VAT rate in the bar's label (22, the ordinary rate, unless said). */
        rate: z.union([z.literal(4), z.literal(5), z.literal(10), z.literal(22)]).default(22),
      })
      .optional(),
    caption: z.string().min(1).max(100).optional(),
  })
  .refine((s) => (s.timeline ? 1 : 0) + (s.split ? 1 : 0) === 1, {
    message: 'a numero slide has either a timeline or a split',
  });

/** La regola: a table of codes, or a text with suppliers' logos. */
export const RegolaSlide = z
  .strictObject({
    template: z.literal('regola'),
    ...titled,
    rows: z
      .array(z.strictObject({ code: z.string().min(1).max(6), text: z.string().min(1).max(60) }))
      .min(2)
      .max(4)
      .optional(),
    body: z.string().min(1).max(160).optional(),
    brands: Brands.optional(),
  })
  .refine((s) => (s.rows ? !s.body && !s.brands : !!s.body && !!s.brands), {
    message: 'a regola slide has either rows, or body and brands',
  });

/** Il caso: one invoice, the line that matters framed, a note under it. */
export const CasoSlide = z.strictObject({
  template: z.literal('caso'),
  ...titled,
  invoice: z.strictObject({
    supplier: z.string().min(1).max(32),
    icon: LinkedInBrand.shape.icon,
    /** The name or initials on the tile when there is no icon (AWS). */
    badge: z.string().min(1).max(4).optional(),
    branch: z.string().min(1).max(32),
    number: z.string().min(1).max(20),
    date: z.string().min(1).max(10),
    amount: z.string().min(1).max(14),
    vat: z.string().min(1).max(20),
  }),
  note: z.string().min(1).max(56),
  /** Green when the invoice is fine as it is, red when it needs an autofattura. */
  tone: z.enum(['ok', 'no']),
});

const Column = z
  .strictObject({
    label: z.string().min(1).max(22),
    /** Green, red, or ink blue for a code. */
    tone: z.enum(['ok', 'no', 'code']),
    verdict: z.string().min(1).max(22),
    brands: Brands.optional(),
    items: z.array(z.string().min(1).max(40)).min(1).max(4).optional(),
  })
  .refine((c) => (c.brands ? 1 : 0) + (c.items ? 1 : 0) === 1, {
    message: 'a column has either brands or items',
  });

/** Il confronto: two columns of logos or cases, each with its verdict. */
export const ConfrontoSlide = z.strictObject({
  template: z.literal('confronto'),
  ...titled,
  columns: z.tuple([Column, Column]),
});

/** Il prodotto: a state of the Refattura app (the ones drawn for 4:5 so far). */
export const ProdottoSlide = z.strictObject({
  template: z.literal('prodotto'),
  ...titled,
  screen: z.enum(['review', 'xml']),
  body: z.string().min(1).max(160),
});

const checklist = { template: z.literal('checklist'), bg: LinkedInBg } as const;

/** La checklist: a cover, numbered points and a closing image, or one card with the items. */
export const ChecklistSlide = z.discriminatedUnion('kind', [
  z.strictObject({ ...checklist, kind: z.literal('cover'), ...titled }),
  z.strictObject({
    ...checklist,
    kind: z.literal('point'),
    n: z.string().min(1).max(3),
    title: titled.title,
    body: z.string().min(1).max(160),
  }),
  z.strictObject({
    ...checklist,
    kind: z.literal('cta'),
    ...titled,
    body: z.string().min(1).max(160),
  }),
  z.strictObject({
    ...checklist,
    kind: z.literal('card'),
    ...titled,
    items: z.array(z.string().min(1).max(40)).min(2).max(4),
  }),
]);

export const LinkedInSlide = z.discriminatedUnion('template', [
  NumeroSlide,
  RegolaSlide,
  CasoSlide,
  ConfrontoSlide,
  ProdottoSlide,
  ChecklistSlide,
]);
export type LinkedInSlide = z.infer<typeof LinkedInSlide>;
export type LinkedInTemplate = LinkedInSlide['template'];

/** Images Buffer publishes in one LinkedIn post (a document takes up to 10 slides). */
export const MAX_LINKEDIN_IMAGES = 9;

/**
 * A creative of its own: published as a multi-image post (`images`, the default: more reach on
 * pages, at most 9), or also packed as a PDF document (`document`: a swipeable carousel on
 * LinkedIn, up to 10).
 */
export const LinkedInImages = z
  .strictObject({
    postId: PostId,
    as: z.enum(['images', 'document']).default('images'),
    slides: z.array(LinkedInSlide).min(1).max(10),
  })
  .superRefine((l, ctx) => {
    // Buffer posts at most 9 images on LinkedIn (publishing spec, "The LinkedIn document of a
    // carousel"); a document has no such limit.
    if (l.as === 'images' && l.slides.length > MAX_LINKEDIN_IMAGES) {
      ctx.addIssue({
        code: 'custom',
        message: `${l.slides.length} images: Buffer posts at most ${MAX_LINKEDIN_IMAGES} on LinkedIn, publish them "as": "document" or drop some`,
        path: ['slides'],
      });
    }
    l.slides.forEach((s, i) => {
      if ('highlight' in s && s.highlight && !s.title.includes(s.highlight)) {
        ctx.addIssue({
          code: 'custom',
          message: `highlight "${s.highlight}" is not in the title "${s.title}"`,
          path: ['slides', i, 'highlight'],
        });
      }
    });
  });
export type LinkedInImages = z.infer<typeof LinkedInImages>;

/**
 * Another post's media with this post's own text: a reel's `out/publish.mp4` (`video`) or a
 * carousel's `out/linkedin.pdf` (`document`). Reels and carousels reach LinkedIn only this way.
 */
export const LinkedInReuse = z.strictObject({
  postId: PostId,
  reuse: z.strictObject({ post: PostId, media: z.enum(['video', 'document']) }),
});
export type LinkedInReuse = z.infer<typeof LinkedInReuse>;

/** linkedin.json; a LinkedIn post without it is text only. */
export const LinkedIn = z.union([LinkedInImages, LinkedInReuse]);
export type LinkedIn = z.infer<typeof LinkedIn>;
