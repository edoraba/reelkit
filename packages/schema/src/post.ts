import { z } from 'zod';

/**
 * Post lifecycle in reelkit, which only generates (spec
 * docs/superpowers/specs/2026-11-30-publishing-design.md): up to `ready-for-review`, then `sent`
 * once `pipeline redo-push` has handed the post to Redo. Review, requests for changes, schedule
 * and publication are Redo's states, never mirrored here.
 */
export const PostStatus = z.enum(['idea', 'scripted', 'rendered', 'ready-for-review', 'sent']);
export type PostStatus = z.infer<typeof PostStatus>;

/** Folder name of a post: `<yyyy-mm-dd>-<slug>`. Also the seed of every random choice. */
export const PostId = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*$/, 'expected <yyyy-mm-dd>-<slug>');
export type PostId = z.infer<typeof PostId>;

/**
 * A LinkedIn post is a post of its own (D-056), never a variant of a reel or a carousel. An `ad`
 * is a video for the paid campaigns (D-059): made like a reel, kept in <content>/ads/, never sent
 * to Redo and never in the profile grid.
 */
export const PostFormat = z.enum(['reel', 'carousel', 'linkedin', 'ad']);
export type PostFormat = z.infer<typeof PostFormat>;

/** Who a LinkedIn post is written for (D-056): the studios, or the companies and freelancers. */
export const LinkedInAudience = z.enum(['commercialisti', 'pmi']);
export type LinkedInAudience = z.infer<typeof LinkedInAudience>;
