import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { runContent, type ContentOptions } from './command';
import { createFsStore } from './fs-store';
import { revisionKey } from './revision';
import { pullPost, pushPost, type SyncContext } from './sync';

const OPTS: ContentOptions = { allowRemovals: false, merge: false, theirs: false, ours: false };
const tmp = () => mkdtempSync(path.join(tmpdir(), 'reelkit-cmd-'));

function setup(): { a: SyncContext; b: SyncContext } {
  const store = createFsStore(tmp());
  const ctx = (machine: string): SyncContext => ({
    store,
    contentDir: path.join(tmp(), 'content'),
    machine,
    author: 'Edoardo',
    now: () => new Date('2026-12-14T16:00:00Z'),
  });
  return { a: ctx('pc-a'), b: ctx('pc-b') };
}

function post(ctx: SyncContext, ref: string, body = '{"title":"v1"}\n'): void {
  const dir = path.join(ctx.contentDir, ...ref.split('/'));
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'post.json'), body);
}

async function quiet<T>(fn: () => Promise<T>): Promise<{ result: T; out: string }> {
  const lines: string[] = [];
  const log = console.log;
  const error = console.error;
  console.log = (...args: unknown[]) => lines.push(args.join(' '));
  console.error = (...args: unknown[]) => lines.push(args.join(' '));
  try {
    return { result: await fn(), out: lines.join('\n') };
  } finally {
    console.log = log;
    console.error = error;
  }
}

test('content pull <id> of an ad that is only in the bucket writes it under ads/', async () => {
  const { a, b } = setup();
  post(a, 'ads/2026-12-03-ad');
  await pushPost(a, 'ads/2026-12-03-ad', {});
  const { result } = await quiet(() => runContent('pull', '2026-12-03-ad', OPTS, [], b));
  assert.equal(result, 0);
  assert.equal(existsSync(path.join(b.contentDir, 'ads', '2026-12-03-ad', 'post.json')), true);
});

test('content status of an unknown id says so and exits 1', async () => {
  const { b } = setup();
  const { result, out } = await quiet(() => runContent('status', '2026-12-99-typo', OPTS, [], b));
  assert.equal(result, 1);
  assert.match(out, /no post/);
});

test('an error on one post does not stop the others', async () => {
  const { a, b } = setup();
  post(a, 'posts/2026-12-01-a');
  post(a, 'posts/2026-12-02-b');
  await pushPost(a, 'posts/2026-12-01-a', {});
  await pushPost(a, 'posts/2026-12-02-b', {});
  await a.store.put(revisionKey('posts/2026-12-01-a', '000002-broken'), Buffer.from('not json'));
  const { result, out } = await quiet(() => runContent('pull', undefined, OPTS, [], b));
  assert.equal(result, 1);
  assert.match(out, /2026-12-01-a/);
  assert.equal(existsSync(path.join(b.contentDir, 'posts', '2026-12-02-b', 'post.json')), true);
});

test('--from without an id is refused', async () => {
  const { b } = setup();
  const { result, out } = await quiet(() =>
    runContent('pull', undefined, { ...OPTS, from: '2' }, [], b),
  );
  assert.equal(result, 1);
  assert.match(out, /--from needs a post id/);
});

test('a pull conflict names the post in the --theirs hint, and both sides with machine and date', async () => {
  const { a, b } = setup();
  post(a, 'posts/2026-12-01-a');
  await pushPost(a, 'posts/2026-12-01-a', {});
  await pullPost(b, 'posts/2026-12-01-a', {});
  post(a, 'posts/2026-12-01-a', '{"title":"from a"}\n');
  post(b, 'posts/2026-12-01-a', '{"title":"from b"}\n');
  await pushPost(a, 'posts/2026-12-01-a', {});
  const { result, out } = await quiet(() => runContent('pull', undefined, OPTS, [], b));
  assert.equal(result, 1);
  assert.match(out, /pipeline content pull 2026-12-01-a --theirs/);
  assert.match(out, /pc-a, 2026-12-14 \d\d:00/);
  assert.match(out, /post\.json \(here: pc-b, modified \d{4}-\d\d-\d\d \d\d:\d\d\)/);
});
