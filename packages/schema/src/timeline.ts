import { z } from 'zod';
import { MascotPlan } from './mascot';
import { MouthCue } from './mouth';
import { PostId } from './post';
import { Scene } from './scene';

/**
 * Resolved timeline of a reel: the script with every timing filled in by the alignment.
 * Written by `pipeline render`, read by the Remotion `Reel` composition as its props.
 */
const Span = z.object({ startMs: z.number(), endMs: z.number() });

export const TimelineBeat = Span.extend({
  id: z.string(),
  palette: z.string(),
  highlight: z.string().optional(),
  pose: z.string().optional(),
  /** Screen units of the beat ("TD17,"), timed on the words the voice says for them. */
  units: z.array(Span.extend({ text: z.string() })),
  /** The explainer scene entering in this beat, with when it enters and leaves (D-038). */
  scene: Scene.and(z.object({ atMs: z.number(), untilMs: z.number() })).optional(),
});
export type TimelineBeat = z.infer<typeof TimelineBeat>;

export const ReelTimeline = z.object({
  postId: PostId,
  /** Voice track, path inside the Remotion public folder. */
  audio: z.string(),
  durationMs: z.number(),
  beats: z.array(TimelineBeat),
  /** Stretches where the voice speaks (mouth moves); outside them the mouth is closed. */
  speech: z.array(Span),
  /** Lip sync (mouth.json, in final time): when present the mouth follows it, not `speech`. */
  mouth: z.array(MouthCue).optional(),
  /** Closing with the logo (D-033): when it starts, how long it lasts, its palette. */
  outro: z.object({ startMs: z.number(), durationMs: z.number(), palette: z.string() }).optional(),
  /** Mascot choreography (mascot.json), when the post has one. */
  mascot: MascotPlan.optional(),
  /** An ad for Meta's campaigns (D-059): its product scene shows a month without Meta's invoices. */
  ad: z.boolean().optional(),
});
export type ReelTimeline = z.infer<typeof ReelTimeline>;
