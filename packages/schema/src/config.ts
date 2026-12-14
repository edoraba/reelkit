import { z } from 'zod';

/**
 * `reelkit.config.json` at the repository root (D-060): where the content lives on disk and in
 * which storage. Committed, never a secret: the storage keys live in Envergo. Strict objects, so a
 * misspelt key is an error instead of a silent default.
 */
export const StorageConfig = z.discriminatedUnion('kind', [
  /** The content stays on disk only: a clone of the public repository without our bucket. */
  z.strictObject({ kind: z.literal('none') }),
  /** Any S3-compatible bucket (Backblaze B2 today), used as a revision store. */
  z.strictObject({
    kind: z.literal('s3'),
    endpoint: z.url(),
    region: z.string().min(1),
    bucket: z.string().min(1),
    prefix: z.string().default(''),
  }),
]);
export type StorageConfig = z.infer<typeof StorageConfig>;

const ContentConfig = z.strictObject({
  /** Relative to the repository root, or absolute. A folder git has never tracked. */
  dir: z.string().min(1).default('../reelkit-content'),
  storage: StorageConfig.default({ kind: 'none' }),
});

export const ReelkitConfig = z.strictObject({
  content: ContentConfig.default({ dir: '../reelkit-content', storage: { kind: 'none' } }),
});
export type ReelkitConfig = z.infer<typeof ReelkitConfig>;

/** The config of a repository without `reelkit.config.json`. */
export const DEFAULT_CONFIG: ReelkitConfig = {
  content: { dir: '../reelkit-content', storage: { kind: 'none' } },
};

/** Parses a config, throwing with the fields at fault. */
export function parseReelkitConfig(raw: unknown): ReelkitConfig {
  const result = ReelkitConfig.safeParse(raw);
  if (!result.success) throw new Error(z.prettifyError(result.error));
  return result.data;
}
