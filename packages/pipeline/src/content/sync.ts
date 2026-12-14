import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { readRecord, writeRecord } from './record';
import {
  blobKey,
  headsOf,
  isSafeRelPath,
  listRevisions,
  revisionKey,
  revisionName,
  type FileEntry,
  type FileMap,
  type PostRef,
  type Revision,
} from './revision';
import { scanPost } from './scan';
import type { ContentStore } from './store';

/**
 * Status, push, pull, log and restore of one post against the revision store (D-060). A push
 * writes a whole revision or nothing; a pull changes the folder only when nothing conflicts; no
 * object in the store is ever overwritten or deleted.
 */
export interface SyncContext {
  store: ContentStore;
  contentDir: string;
  machine: string;
  author: string;
  now: () => Date;
}

/** Files a post cannot lose by accident: a push without them needs `allowRemovals`. */
export const INPUT_FILES = [
  'post.json',
  'script.json',
  'carousel.json',
  'linkedin.json',
  'voice.raw.wav',
  'voice.wav',
];

export class ContentConflictError extends Error {
  constructor(
    readonly post: PostRef,
    readonly files: string[],
    message: string,
  ) {
    super(message);
    this.name = 'ContentConflictError';
  }
}

export interface PostStatus {
  post: PostRef;
  base: string | null;
  heads: string[];
  added: string[];
  changed: string[];
  removed: string[];
  behind: boolean;
  forked: boolean;
  isNew: boolean;
}

function folderOf(ctx: SyncContext, post: PostRef): string {
  if (!isSafeRelPath(post)) throw new Error(`${post}: not a post folder`);
  return path.join(ctx.contentDir, ...post.split('/'));
}

/** A file of a post folder; refuses any path that would land outside it (D-060). */
function fileOf(ctx: SyncContext, post: PostRef, rel: string): string {
  const folder = folderOf(ctx, post);
  const abs = path.resolve(folder, ...rel.split('/'));
  const inside = path.relative(folder, abs);
  if (!isSafeRelPath(rel) || inside === '' || inside.startsWith('..') || path.isAbsolute(inside))
    throw new Error(`${post}: refusing the path ${JSON.stringify(rel)}, it leaves the post folder`);
  return abs;
}
/** `2026-12-14 17:31` in this PC's time zone. */
export function localTime(date: string | Date): string {
  const d = new Date(date);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}

/**
 * The post or ad of an id: its folder here, or, for a pull on a PC that never had it, its
 * revisions in the bucket. An unknown id, or one in both posts and ads, is an error.
 */
export async function resolvePost(ctx: SyncContext, id: string): Promise<PostRef> {
  if (!isSafeRelPath(id) || id.includes('/')) throw new Error(`${id}: not a post id`);
  const refs = [`ads/${id}`, `posts/${id}`] as PostRef[];
  const here = refs.filter((ref) => existsSync(path.join(ctx.contentDir, ...ref.split('/'))));
  const found =
    here.length > 0
      ? here
      : (
          await Promise.all(
            refs.map(async (ref) =>
              (await ctx.store.list(`revisions/${ref}/`)).length > 0 ? ref : null,
            ),
          )
        ).filter((ref): ref is PostRef => ref !== null);
  if (found.length === 0)
    throw new Error(`${id}: no post or ad with this id here or in the bucket`);
  if (found.length > 1) throw new Error(`${id} is both a post and an ad: rename one`);
  return found[0]!;
}

const same = (a: FileEntry | undefined, b: FileEntry | undefined) => a?.sha256 === b?.sha256;
const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

function diff(
  from: FileMap,
  to: FileMap,
): { added: string[]; changed: string[]; removed: string[] } {
  const added = Object.keys(to).filter((p) => !from[p]);
  const changed = Object.keys(to).filter((p) => from[p] && from[p].sha256 !== to[p]!.sha256);
  const removed = Object.keys(from).filter((p) => !to[p]);
  return { added: added.sort(), changed: changed.sort(), removed: removed.sort() };
}

/** A revision named by its full name, or by its number when only one revision has it. */
function resolveRevision(revisions: Map<string, Revision>, ref: string, post: PostRef): string {
  if (revisions.has(ref)) return ref;
  const number = Number(ref);
  if (!Number.isInteger(number)) throw new Error(`${post}: no revision ${ref}`);
  const names = [...revisions].filter(([, r]) => r.number === number).map(([n]) => n);
  if (names.length === 0) throw new Error(`${post}: no revision ${ref}`);
  if (names.length > 1)
    throw new Error(`${post}: revision ${ref} is in a fork, name one of ${names.join(', ')}`);
  return names[0]!;
}

/** Blob bytes, checked against their name: a damaged object never reaches the folder. */
async function fetchBlob(store: ContentStore, entry: FileEntry, rel: string): Promise<Buffer> {
  const bytes = await store.get(blobKey(entry.sha256));
  if (sha256(bytes) !== entry.sha256)
    throw new Error(`${rel}: the stored blob does not match its sha256 ${entry.sha256}`);
  return bytes;
}

function writeAtomic(abs: string, bytes: Buffer): void {
  mkdirSync(path.dirname(abs), { recursive: true });
  writeFileSync(`${abs}.tmp.pull`, bytes);
  renameSync(`${abs}.tmp.pull`, abs);
}

export async function postStatus(ctx: SyncContext, post: PostRef): Promise<PostStatus> {
  const entry = readRecord(ctx.contentDir).posts[post];
  const base = entry?.base ?? null;
  const local = await scanPost(folderOf(ctx, post));
  const revisions = await listRevisions(ctx.store, post);
  const heads = headsOf(revisions);
  return {
    post,
    base,
    heads,
    ...diff(entry?.files ?? {}, local),
    behind: heads.some((h) => h !== base),
    forked: heads.length > 1,
    isNew: revisions.size === 0,
  };
}

function defaultMessage(paths: string[]): string {
  if (paths.length === 0) return 'merge';
  const shown = paths.slice(0, 5).join(', ');
  return `changed: ${shown}${paths.length > 5 ? ` and ${paths.length - 5} more` : ''}`;
}

export async function pushPost(
  ctx: SyncContext,
  post: PostRef,
  opts: { message?: string; allowRemovals?: boolean; merge?: boolean },
): Promise<{ revision: string | null; uploaded: number; forkedAfter: boolean }> {
  const record = readRecord(ctx.contentDir);
  const entry = record.posts[post];
  const base = entry?.base ?? null;
  const baseFiles = entry?.files ?? {};
  const local = await scanPost(folderOf(ctx, post));
  const revisions = await listRevisions(ctx.store, post);
  const heads = headsOf(revisions);

  if (heads.length > 1 && !opts.merge)
    throw new ContentConflictError(
      post,
      [],
      `${post} is forked (${heads.join(', ')}): pull one head with --from, bring in what is needed with restore, then push --merge`,
    );
  if (heads.length > 0 && (base === null || !heads.includes(base)))
    throw new ContentConflictError(
      post,
      [],
      `${post} has revisions this folder is not based on (${heads.join(', ')}): pull first`,
    );
  if (heads.length === 0 && base !== null)
    throw new Error(
      `${post}: the sync record names revision ${base} but the bucket has none of this post (another bucket?)`,
    );

  const { added, changed, removed } = diff(baseFiles, local);
  const touched = [...added, ...changed, ...removed].sort();
  const merging = Boolean(opts.merge) && heads.length > 1;
  if (touched.length === 0 && !merging) return { revision: null, uploaded: 0, forkedAfter: false };

  if (!opts.allowRemovals) {
    const lostInputs = INPUT_FILES.filter((f) => baseFiles[f] && !local[f]);
    const most = removed.length > Object.keys(baseFiles).length / 2;
    if (lostInputs.length > 0 || most)
      throw new ContentConflictError(
        post,
        removed,
        `${post}: this push would drop ${lostInputs.length > 0 ? lostInputs.join(', ') : `${removed.length} of ${Object.keys(baseFiles).length} files`}; if that is meant, push again with --allow-removals`,
      );
  }

  let uploaded = 0;
  for (const [rel, entryLocal] of Object.entries(local)) {
    const key = blobKey(entryLocal.sha256);
    if (await ctx.store.has(key)) continue;
    const bytes = readFileSync(fileOf(ctx, post, rel));
    if (sha256(bytes) !== entryLocal.sha256)
      throw new Error(`${post}/${rel} changed while pushing: push again`);
    await ctx.store.put(key, bytes);
    uploaded++;
  }

  const parents = merging ? heads : base ? [base] : [];
  const number = Math.max(0, ...parents.map((p) => revisions.get(p)!.number)) + 1;
  const name = revisionName(number);
  const revision: Revision = {
    post,
    number,
    parents,
    createdAt: ctx.now().toISOString(),
    machine: ctx.machine,
    author: ctx.author,
    message: opts.message ?? defaultMessage(touched),
    files: local,
  };
  await ctx.store.put(
    revisionKey(post, name),
    Buffer.from(JSON.stringify(revision, null, 2) + '\n'),
  );

  const forkedAfter = headsOf(await listRevisions(ctx.store, post)).length > 1;
  record.posts[post] = { base: name, files: local };
  writeRecord(ctx.contentDir, record);
  return { revision: name, uploaded, forkedAfter };
}

export async function pullPost(
  ctx: SyncContext,
  post: PostRef,
  opts: { theirs?: boolean; ours?: boolean; from?: string },
): Promise<{ written: string[]; deleted: string[]; conflicts: string[]; base: string | null }> {
  const record = readRecord(ctx.contentDir);
  const revisions = await listRevisions(ctx.store, post);
  const heads = headsOf(revisions);
  // A record whose base is not in this bucket is no base at all: pull as a first pull.
  const entry =
    record.posts[post] && revisions.has(record.posts[post].base) ? record.posts[post] : undefined;
  if (heads.length === 0)
    return { written: [], deleted: [], conflicts: [], base: entry?.base ?? null };

  let target: string;
  if (opts.from !== undefined) {
    target = resolveRevision(revisions, opts.from, post);
    if (!heads.includes(target))
      throw new Error(`${post}: ${target} is not a head (${heads.join(', ')})`);
  } else if (heads.length > 1) {
    throw new ContentConflictError(
      post,
      [],
      `${post} is forked (${heads.join(', ')}): pull one head with --from <name>`,
    );
  } else target = heads[0]!;
  if (entry?.base === target) return { written: [], deleted: [], conflicts: [], base: target };

  const theirs = revisions.get(target)!.files;
  const local = await scanPost(folderOf(ctx, post));
  const toWrite: string[] = [];
  const toDelete: string[] = [];
  const conflicts: string[] = [];
  const paths = [
    ...new Set([...Object.keys(theirs), ...Object.keys(local), ...Object.keys(entry?.files ?? {})]),
  ].sort();
  for (const p of paths) {
    if (entry) {
      const remoteChanged = !same(entry.files[p], theirs[p]);
      const localChanged = !same(entry.files[p], local[p]);
      if (!remoteChanged || same(local[p], theirs[p])) continue;
      if (!localChanged) (theirs[p] ? toWrite : local[p] ? toDelete : []).push(p);
      else conflicts.push(p);
    } else {
      // First pull: adopt what matches, keep local additions, write what is missing.
      if (theirs[p] && local[p] && !same(theirs[p], local[p])) conflicts.push(p);
      else if (theirs[p] && !local[p]) toWrite.push(p);
    }
  }
  if (conflicts.length > 0 && !opts.theirs && !opts.ours)
    throw new ContentConflictError(
      post,
      conflicts,
      `${post}: changed here and in ${target} (${revisions.get(target)!.machine}, ${localTime(revisions.get(target)!.createdAt)}). ` +
        `Run \`pipeline content pull ${post.slice(post.indexOf('/') + 1)} --theirs\` to take the bucket's, ` +
        `or \`--ours\` to keep these and push them after`,
    );
  if (opts.theirs) toWrite.push(...conflicts.filter((p) => theirs[p]));
  if (opts.theirs) toDelete.push(...conflicts.filter((p) => !theirs[p] && local[p]));

  // Every blob first, checked: a damaged one stops the pull before the folder changes.
  const bytes = new Map<string, Buffer>();
  for (const p of toWrite) bytes.set(p, await fetchBlob(ctx.store, theirs[p]!, `${post}/${p}`));
  for (const p of toWrite) writeAtomic(fileOf(ctx, post, p), bytes.get(p)!);
  for (const p of toDelete) rmSync(fileOf(ctx, post, p), { force: true });

  record.posts[post] = { base: target, files: theirs };
  writeRecord(ctx.contentDir, record);
  return { written: toWrite.sort(), deleted: toDelete.sort(), conflicts, base: target };
}

export async function logPost(
  ctx: SyncContext,
  post: PostRef,
): Promise<Array<{ name: string; revision: Revision; changed: string[] }>> {
  const revisions = await listRevisions(ctx.store, post);
  return [...revisions]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([name, revision]) => {
      const parent = revision.parents[0] ? revisions.get(revision.parents[0])?.files : undefined;
      const d = diff(parent ?? {}, revision.files);
      return { name, revision, changed: [...d.added, ...d.changed, ...d.removed].sort() };
    });
}

/** Writes an earlier revision's files (all, or the named ones) into the folder as local changes. */
export async function restorePost(
  ctx: SyncContext,
  post: PostRef,
  ref: string,
  files?: string[],
): Promise<string[]> {
  const revisions = await listRevisions(ctx.store, post);
  const revision = revisions.get(resolveRevision(revisions, ref, post))!;
  const wanted = files && files.length > 0 ? files : Object.keys(revision.files);
  const missing = wanted.filter((f) => !revision.files[f]);
  if (missing.length > 0) throw new Error(`${post}: revision ${ref} has no ${missing.join(', ')}`);
  const bytes = new Map<string, Buffer>();
  for (const f of wanted)
    bytes.set(f, await fetchBlob(ctx.store, revision.files[f]!, `${post}/${f}`));
  for (const f of wanted) writeAtomic(fileOf(ctx, post, f), bytes.get(f)!);
  return wanted.sort();
}
