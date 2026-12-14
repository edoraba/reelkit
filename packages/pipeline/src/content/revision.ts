import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import type { ContentStore } from './store';

/**
 * The content's revision store (D-060). A file is a blob named by its SHA-256, written once. A
 * push of a post writes one revision: the post's files, its parents, who, where, when and why.
 * Revisions are append-only; a post's head is the revision no other names as a parent.
 */
export const FileEntry = z.strictObject({
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  size: z.number().int().nonnegative(),
});
export type FileEntry = z.infer<typeof FileEntry>;
/** Post-relative paths with `/` on every OS. */
export type FileMap = Record<string, FileEntry>;

/**
 * A path a revision may name: relative, `/`-separated, and unable to leave its folder. Revisions
 * come from the bucket, so a tampered one must never make a pull write elsewhere on disk.
 */
export function isSafeRelPath(p: string): boolean {
  if (p === '' || p.startsWith('/') || /[\\:\0]/.test(p)) return false;
  return p.split('/').every((seg) => seg !== '' && seg !== '.' && seg !== '..');
}
const SafeRelPath = z.string().refine(isSafeRelPath, 'not a safe relative path');

export type PostRef = `posts/${string}` | `ads/${string}`;
const POST_REF = /^(posts|ads)\/[^/]+$/;
export const PostRefSchema = z.custom<PostRef>(
  (v) => typeof v === 'string' && POST_REF.test(v) && isSafeRelPath(v),
  'a post is posts/<id> or ads/<id>',
);

export const Revision = z.strictObject({
  post: PostRefSchema,
  number: z.number().int().positive(),
  /** Names of the parent revisions: none for the first, two or more for a merge. */
  parents: z.array(z.string()),
  createdAt: z.string(),
  machine: z.string(),
  author: z.string(),
  message: z.string(),
  files: z.record(SafeRelPath, FileEntry),
});
export type Revision = z.infer<typeof Revision>;

const NAME = /^\d{6}-[0-9a-z]{6}$/;

export function blobKey(sha256: string): string {
  return `blobs/${sha256.slice(0, 2)}/${sha256}`;
}

/** `000007-k3f9q2`: sorted by number, unique across PCs by the suffix. */
export function revisionName(number: number): string {
  const suffix = [...randomBytes(6)].map((b) => (b % 36).toString(36)).join('');
  return `${String(number).padStart(6, '0')}-${suffix}`;
}

export function revisionKey(post: PostRef, name: string): string {
  return `revisions/${post}/${name}.json`;
}

/** Every revision of a post, by name, sorted. */
export async function listRevisions(
  store: ContentStore,
  post: PostRef,
): Promise<Map<string, Revision>> {
  const prefix = `revisions/${post}/`;
  const keys = (await store.list(prefix)).filter((k) => k.endsWith('.json'));
  const out = new Map<string, Revision>();
  for (const key of keys.sort()) {
    const name = key.slice(prefix.length, -'.json'.length);
    if (!NAME.test(name)) continue;
    const revision = Revision.parse(JSON.parse((await store.get(key)).toString('utf8')));
    if (revision.post !== post) throw new Error(`${key} belongs to ${revision.post}`);
    out.set(name, revision);
  }
  return out;
}

/** The posts and ads that have at least one revision in the store, sorted. */
export async function listRemotePosts(store: ContentStore): Promise<PostRef[]> {
  const posts = new Set<PostRef>();
  for (const key of await store.list('revisions/')) {
    const m = /^revisions\/((?:posts|ads)\/[^/]+)\//.exec(key);
    if (m && isSafeRelPath(m[1]!)) posts.add(m[1] as PostRef);
  }
  return [...posts].sort();
}

/** The revisions no other revision names as a parent, sorted: one normally, two in a fork. */
export function headsOf(revisions: Map<string, Revision>): string[] {
  const parents = new Set([...revisions.values()].flatMap((r) => r.parents));
  return [...revisions.keys()].filter((name) => !parents.has(name)).sort();
}
