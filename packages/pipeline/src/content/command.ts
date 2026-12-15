import { spawnSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { config, contentDir } from '../paths';
import { secret } from '../secrets';
import { createS3Store } from './s3-store';
import type { ContentStore } from './store';
import {
  ContentConflictError,
  logPost,
  postStatus,
  pullPost,
  pushPost,
  localTime,
  resolvePost,
  restorePost,
  type SyncContext,
} from './sync';
import { listRemotePosts, type PostRef } from './revision';
import { localPosts } from './scan';

/** The content's bucket from reelkit.config.json and the two keys from Envergo (D-060). */
export function openContentStore(): ContentStore {
  const storage = config.content.storage;
  if (storage.kind === 'none')
    throw new Error(
      'content storage is `none` in reelkit.config.json: set content.storage to the s3 bucket to push and pull',
    );
  return createS3Store(storage, {
    keyId: secret('CONTENT_S3_KEY_ID'),
    secretKey: secret('CONTENT_S3_SECRET_KEY'),
  });
}

function gitUser(): string {
  const r = spawnSync('git', ['config', 'user.name'], { encoding: 'utf8', windowsHide: true });
  return r.status === 0 && r.stdout.trim() ? r.stdout.trim() : 'unknown';
}

export function syncContext(store: ContentStore): SyncContext {
  return { store, contentDir, machine: os.hostname(), author: gitUser(), now: () => new Date() };
}

/**
 * Pushes one post (or ad) to the bucket after a command changed it (`ready`, `redo-push`), when
 * the storage is s3. Prints what happened; false when the push failed, with what to run.
 */
export async function pushToBucket(id: string, message: string): Promise<boolean> {
  if (config.content.storage.kind !== 's3') return true;
  try {
    const kind = existsSync(path.join(contentDir, 'ads', id)) ? 'ads' : 'posts';
    const r = await pushPost(syncContext(openContentStore()), `${kind}/${id}`, { message });
    console.log(
      r.revision
        ? `pushed: revision ${r.revision.slice(0, 6)} (${r.uploaded} files uploaded)`
        : 'pushed: nothing new',
    );
    return true;
  } catch (err) {
    console.log(
      `not pushed: ${err instanceof Error ? err.message : String(err)}, run \`pipeline content push ${id}\``,
    );
    return false;
  }
}

/** ` (here: <machine>, modified <date>)` of a file of this folder, or nothing if it is gone. */
function localSide(ctx: SyncContext, post: PostRef, file: string): string {
  try {
    const mtime = statSync(path.join(ctx.contentDir, ...post.split('/'), ...file.split('/'))).mtime;
    return ` (here: ${ctx.machine}, modified ${localTime(mtime)})`;
  } catch {
    return '';
  }
}

const idOf = (post: PostRef) => post.slice(post.indexOf('/') + 1);
const short = (name: string | null) => (name ? name.slice(0, 6) : 'none');

export interface ContentOptions {
  message?: string;
  allowRemovals: boolean;
  merge: boolean;
  theirs: boolean;
  ours: boolean;
  from?: string;
}

/**
 * `pipeline content status|push|pull|log|restore [id]`: over one post, or over every post here
 * and in the bucket. Returns the exit code: 1 when something is left to do or was refused. An
 * error on one post is printed and the others go on. `ctx` is for the tests (a folder store).
 */
export async function runContent(
  sub: string | undefined,
  id: string | undefined,
  opts: ContentOptions,
  files: string[] = [],
  ctx?: SyncContext,
): Promise<number> {
  const subs = ['status', 'push', 'pull', 'log', 'restore'];
  if (!sub || !subs.includes(sub)) {
    console.error(`content needs one of: ${subs.join(', ')}`);
    return 1;
  }
  if (opts.theirs && opts.ours) {
    console.error('pull takes --theirs or --ours, not both');
    return 1;
  }
  if ((sub === 'log' || sub === 'restore') && !id) {
    console.error(`content ${sub} needs a post id`);
    return 1;
  }
  if (sub === 'restore' && !opts.from) {
    console.error('content restore needs --from <revision> (a number, or a full name in a fork)');
    return 1;
  }
  if (opts.from !== undefined && !id) {
    console.error('--from needs a post id: a revision belongs to one post');
    return 1;
  }

  const context = ctx ?? syncContext(openContentStore());
  const dir = context.contentDir;
  let posts: PostRef[];
  try {
    posts = id
      ? [await resolvePost(context, id)]
      : sub === 'push'
        ? localPosts(dir)
        : [...new Set([...localPosts(dir), ...(await listRemotePosts(context.store))])].sort();
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    return 1;
  }

  let code = 0;
  for (const post of posts) {
    const name = idOf(post);
    try {
      if (sub === 'status') {
        const s = await postStatus(context, post);
        const local = [
          s.changed.length && `${s.changed.length} changed`,
          s.added.length && `${s.added.length} added`,
          s.removed.length && `${s.removed.length} removed`,
        ].filter(Boolean);
        const state = s.isNew
          ? 'new'
          : s.forked
            ? `forked (${s.heads.join(', ')})`
            : s.behind
              ? `behind (${short(s.heads[0] ?? null)}, here ${short(s.base)})`
              : local.length === 0
                ? 'up to date'
                : null;
        console.log(`${name}: ${[state, ...local].filter(Boolean).join(', ')}`);
        if (s.isNew || s.behind || s.forked || local.length > 0) code = 1;
      } else if (sub === 'push') {
        const r = await pushPost(context, post, {
          message: opts.message,
          allowRemovals: opts.allowRemovals,
          merge: opts.merge,
        });
        console.log(
          r.revision
            ? `${name}: revision ${short(r.revision)} (${r.uploaded} file${r.uploaded === 1 ? '' : 's'} uploaded)`
            : `${name}: nothing to push`,
        );
        if (r.forkedAfter) {
          console.log(
            `  another PC pushed at the same time: ${name} is forked, run \`pipeline content status ${name}\``,
          );
          code = 1;
        }
      } else if (sub === 'pull') {
        const r = await pullPost(context, post, {
          theirs: opts.theirs,
          ours: opts.ours,
          from: opts.from,
        });
        const did = [
          r.written.length && `${r.written.length} written`,
          r.deleted.length && `${r.deleted.length} deleted`,
          r.conflicts.length &&
            (opts.ours
              ? `${r.conflicts.length} kept as here (push them)`
              : `${r.conflicts.length} of them over local edits`),
        ].filter(Boolean);
        console.log(
          `${name}: ${did.length ? `${did.join(', ')}, at ${short(r.base)}` : 'up to date'}`,
        );
      } else if (sub === 'log') {
        for (const e of await logPost(context, post)) {
          const r = e.revision;
          console.log(
            `${e.name}  ${localTime(r.createdAt)}  ${r.author}@${r.machine}  ${r.message}`,
          );
          if (r.parents.length > 1) console.log(`  merge of ${r.parents.join(', ')}`);
          for (const f of e.changed.slice(0, 12)) console.log(`  ${f}`);
          if (e.changed.length > 12) console.log(`  and ${e.changed.length - 12} more`);
        }
      } else {
        const written = await restorePost(context, post, opts.from!, files);
        console.log(
          `${name}: ${written.length} file${written.length === 1 ? '' : 's'} restored from ${opts.from}, push to record them`,
        );
      }
    } catch (err) {
      code = 1;
      if (err instanceof ContentConflictError) {
        // The engine's message already starts with the post; each file with this side's date.
        console.log(err.message);
        for (const f of err.files) console.log(`  ${f}${localSide(context, post, f)}`);
      } else console.log(`${name}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return code;
}
