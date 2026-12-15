import { z } from 'zod';
import { AltScene, Eyes, MascotAction, Trigger } from './mascot';
import { LinkedInAudience, PostFormat, PostId, PostStatus } from './post';
import { Scene } from './scene';

/**
 * script.json: the reel as a list of beats (guidelines/generation.md). Only screen text is
 * written; the voice text comes from the pronunciation pass and every timing from the
 * alignment, so nothing here is in seconds.
 */

/** Words as the guidelines count them: whitespace separated, punctuation ignored. */
export const wordsOf = (text: string): string[] =>
  text
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}€%]+|[^\p{L}\p{N}€%]+$/gu, ''))
    .filter(Boolean);

/** True when a screen text unit holds the highlighted word, also after an elision (l'autofattura). */
export const holdsHighlight = (text: string, highlight: string): boolean =>
  wordsOf(text).some(
    (w) => w === highlight || (/['’]/.test(w) && w.split(/['’]/).pop() === highlight),
  );

export const Beat = z
  .object({
    id: z.string().regex(/^b\d{2}$/, 'expected b01, b02...'),
    /** Screen text of the beat, Italian. TD17 and 49,99 € stay as written; the voice spells them. */
    say: z.string().min(1),
    /** Cut-paper palette key (@reelkit/brand cutoutPalettes): blu, notte, azzurro, ghiaccio, viola, lavanda. */
    palette: z.string(),
    /** The one highlighted word of the beat, as it appears in `say` (punctuation excluded). */
    highlight: z.string().optional(),
    /** What the mascot does in the beat (idle and automatic behaviors if absent). */
    mascot: z
      .object({
        pose: z.string().optional(),
        /** An authored gag (design section 5). */
        action: MascotAction.optional(),
        /** Word of `say` the action lands on. */
        at: z.string().optional(),
        /** A rare alternative scene replacing the mascot for this beat (at most one per reel). */
        scene: AltScene.optional(),
      })
      .optional(),
    /** The scene change into this beat, started by a mascot gesture (at most 2 per reel). */
    transition: z.object({ trigger: Trigger }).optional(),
    /** An explainer scene entering in this beat (D-038). */
    scene: Scene.optional(),
  })
  .superRefine((beat, ctx) => {
    const words = wordsOf(beat.say);
    if (words.length < 2 || words.length > 14) {
      ctx.addIssue({
        code: 'custom',
        message: `beat ${beat.id}: ${words.length} words, keep 4 to 14 (CTA and closings may be shorter)`,
      });
    }
    if (beat.highlight && !holdsHighlight(beat.say, beat.highlight)) {
      ctx.addIssue({
        code: 'custom',
        message: `beat ${beat.id}: highlight "${beat.highlight}" is not a word of "${beat.say}"`,
      });
    }
    if (beat.mascot?.scene && beat.mascot.action) {
      ctx.addIssue({
        code: 'custom',
        message: `beat ${beat.id}: an alternative scene replaces the mascot, it cannot also have an action`,
      });
    }
    const at = beat.mascot?.at;
    if (at && !holdsHighlight(beat.say, at)) {
      ctx.addIssue({
        code: 'custom',
        message: `beat ${beat.id}: mascot.at "${at}" is not a word of "${beat.say}"`,
      });
    }
    const sceneAt = beat.scene?.at;
    if (sceneAt && !holdsHighlight(beat.say, sceneAt)) {
      ctx.addIssue({
        code: 'custom',
        message: `beat ${beat.id}: scene at "${sceneAt}" is not a word of "${beat.say}"`,
      });
    }
  });
export type Beat = z.infer<typeof Beat>;

export const Script = z
  .object({
    postId: PostId,
    /** Rubric name, for reference only: no rubric label is drawn on screen (D-047). */
    kicker: z.string().optional(),
    beats: z.array(Beat).min(2),
    /** Open loop: the beat that pays off the hook's promise, before the CTA (D-038). */
    payoff: z.string().optional(),
    /**
     * An ad's silence before the voice, ms, on top of the tight voice's own 100 ms: the first
     * words got lost when the voice started on frame 0 (the ads team, 2026-12-03, D-059). Added
     * by `align`; a reel keeps none, its first word comes by 0.3 s.
     */
    voiceDelayMs: z.number().int().min(0).max(2000).optional(),
  })
  .superRefine((script, ctx) => {
    const ids = script.beats.map((b) => b.id);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: 'custom', message: 'beat ids must be unique' });
    }
    script.beats.forEach((b, i) => {
      const until = b.scene?.until;
      if (until !== undefined && ids.indexOf(until) <= i) {
        ctx.addIssue({
          code: 'custom',
          message: `beat ${b.id}: scene until "${until}" is not a later beat`,
        });
      }
    });
    if (script.payoff !== undefined) {
      const at = ids.indexOf(script.payoff);
      if (at <= 0 || at === ids.length - 1) {
        ctx.addIssue({
          code: 'custom',
          message: `payoff "${script.payoff}" must be a beat between the hook and the CTA`,
        });
      }
    }
    const scenes = script.beats.filter((b) => b.mascot?.scene);
    if (scenes.length > 1) {
      ctx.addIssue({ code: 'custom', message: 'at most one alternative mascot scene per reel' });
    }
    const triggers = script.beats.filter((b) => b.transition);
    if (triggers.length > 2) {
      ctx.addIssue({ code: 'custom', message: 'at most 2 mascot-triggered transitions per reel' });
    }
    if (triggers.filter((b) => b.transition?.trigger === 'pull').length > 1) {
      ctx.addIssue({ code: 'custom', message: 'at most one pull transition per reel' });
    }
    if (script.beats[0]?.transition) {
      ctx.addIssue({ code: 'custom', message: 'the first beat has no transition to trigger' });
    }
  });
export type Script = z.infer<typeof Script>;

/** Mascot poses a cover may ask for (guidelines/generation.md, "Mascot in the beat"). */
export const COVER_POSES = [
  'neutral',
  'arms-up',
  'wave',
  'point',
  'shrug',
  'think',
  'hold',
  'lean',
  'lean-r',
  'hide',
  'type',
  'stamp',
  'walk',
  'push',
  'pull',
] as const;

/**
 * The cover of a reel (spec docs/superpowers/specs/2026-11-27-reel-covers-design.md): its text
 * lives here, not in script.json, so a cover edit never makes the voice timings stale. The card
 * is always one of the reel's own scenes: the first beat's, or the beat named by `beat`.
 */
export const PostCover = z.object({
  /** At most 6 words; `highlight` is a part of it (both checked by `pipeline check`). */
  title: z.string().min(1).max(60),
  highlight: z.string().min(1),
  stamp: z.object({ word: z.string().min(1).max(8), tone: z.enum(['ok', 'no']) }).optional(),
  /** Id of the beat whose scene is the card, when the hook's card does not read as a cover. */
  beat: z.string().optional(),
  mascot: z.object({ pose: z.enum(COVER_POSES).optional(), eyes: Eyes.optional() }).optional(),
});
export type PostCover = z.infer<typeof PostCover>;

/** post.json: state and published text of a post. */
export const Post = z.object({
  id: PostId,
  /** Publication date, yyyy-mm-dd. */
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: PostStatus,
  format: PostFormat,
  /**
   * What the post is for (D-038): sign-ups on refattura.it, or informing on Refattura's topics;
   * `recommend` (a commercialista recommends Refattura to the clients) only on LinkedIn posts
   * (LinkedIn post spec, checked by `pipeline check`).
   */
  goal: z.enum(['signup', 'inform', 'recommend']),
  /** Rubric name as published (guidelines/strategy.md); required on reels and carousels by `check`. */
  rubric: z.string().optional(),
  /** Who a LinkedIn post is written for (D-056); only on LinkedIn posts (`check`). */
  audience: LinkedInAudience.optional(),
  title: z.string(),
  caption: z.string(),
  /** 3 to 5 on reels and carousels, 0 to 3 on LinkedIn posts (`check`). */
  hashtags: z.array(z.string().regex(/^#\S+$/)).max(5),
  /**
   * The sources line, published after the caption and before the hashtags ("Fonte: ..."):
   * Buffer Free has no first comment (publishing spec, "Sources").
   */
  sourceLine: z.string().optional(),
  /** Official sources behind every regulatory statement, with the date they were checked. */
  sources: z.array(z.object({ title: z.string(), url: z.url(), checked: z.string() })),
  /** A reel's cover (a carousel's cover is its first slide, a LinkedIn post's its first image). */
  cover: PostCover.optional(),
  /**
   * The hand-off to Redo (publishing spec, `redo-push`): the document, when reelkit last wrote
   * it, per field Redo's hash after reelkit's last write (`hash`, the `ifHash` of the next one, so
   * a person's edit is never overwritten) and the SHA-256 of the value reelkit sent (`sent`), and
   * the uploaded media as file SHA-256 to Redo asset id.
   */
  redo: z
    .object({
      documentId: z.string(),
      pushedAt: z.string().optional(),
      fields: z.record(z.string(), z.object({ hash: z.string(), sent: z.string() })),
      assets: z.record(z.string(), z.string()),
    })
    .optional(),
});
export type Post = z.infer<typeof Post>;
