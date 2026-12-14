import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { config, contentDir } from '../paths';
import { postDir } from '../post/post';
import { secret } from '../secrets';
import { createS3Store } from './s3-store';
import type { ContentStore } from './store';
import {
  ContentConflictError,
  logPost,
  postStatus,
  pullPost,
  pushPost,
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

/** `posts/<id>` or `ads/<id>` of an id, wherever its folder is (or will be, for a pull). */
function refOf(id: string): PostRef {
  const kind = path.basename(path.dirname(postDir(id)));
  return `${kind === 'ads' ? 'ads' : 'posts'}/${id}` as PostRef;
}

/** `2026-12-14 17:31` in this PC's time zone. */
function localTime(iso: string): string {
  const d = new Date(iso);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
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
 * and in the bucket. Returns the exit code: 1 when something is left to do or was refused.
 */
export async function runContent(
  sub: string | undefined,
  id: string | undefined,
  opts: ContentOptions,
  files: string[] = [],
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

  const store = openContentStore();
  const ctx = syncContext(store);
  const posts = id
    ? [refOf(id)]
    : sub === 'push'
      ? localPosts(contentDir)
      : [...new Set([...localPosts(contentDir), ...(await listRemotePosts(store))])].sort();

  let code = 0;
  for (const post of posts) {
    const name = idOf(post);
    try {
      if (sub === 'status') {
        const s = await postStatus(ctx, post);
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
        const r = await pushPost(ctx, post, {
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
        const r = await pullPost(ctx, post, {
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
        for (const e of await logPost(ctx, post)) {
          const r = e.revision;
          console.log(
            `${e.name}  ${localTime(r.createdAt)}  ${r.author}@${r.machine}  ${r.message}`,
          );
          if (r.parents.length > 1) console.log(`  merge of ${r.parents.join(', ')}`);
          for (const f of e.changed.slice(0, 12)) console.log(`  ${f}`);
          if (e.changed.length > 12) console.log(`  and ${e.changed.length - 12} more`);
        }
      } else {
        const written = await restorePost(ctx, post, opts.from!, files);
        console.log(
          `${name}: ${written.length} file${written.length === 1 ? '' : 's'} restored from ${opts.from}, push to record them`,
        );
      }
    } catch (err) {
      code = 1;
      if (err instanceof ContentConflictError) {
        // The engine's message already starts with the post.
        console.log(err.message);
        for (const f of err.files) console.log(`  ${f}`);
      } else throw err;
    }
  }
  return code;
}
