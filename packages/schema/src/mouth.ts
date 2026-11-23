import { z } from 'zod';
import { PostId } from './post';

/**
 * Mouth shapes of the lip sync (Rhubarb Lip Sync letters, Preston Blair style):
 * A closed (M, B, P), B slightly open (most consonants, "i"), C open ("e"), D wide open ("a"),
 * E rounded ("o"), F puckered ("u", "w"), G upper teeth on the lower lip (F, V),
 * H tongue up (L), X rest (silence).
 */
export const LipShape = z.enum(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'X']);
export type LipShape = z.infer<typeof LipShape>;

export const MouthCue = z.object({
  startMs: z.number(),
  endMs: z.number(),
  shape: LipShape,
});
export type MouthCue = z.infer<typeof MouthCue>;

/** mouth.json of a post: the lip sync of voice.wav, in voice time (before any stretch). */
export const MouthTrack = z.object({
  postId: PostId,
  /** Fingerprint of voice.wav and words.json: render refuses a stale track. */
  inputs: z.string(),
  cues: z.array(MouthCue),
});
export type MouthTrack = z.infer<typeof MouthTrack>;
