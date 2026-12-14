import assert from 'node:assert/strict';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createFsStore } from './fs-store';
import { blobKey, headsOf, listRevisions, revisionKey, type PostRef } from './revision';
import { scanPost } from './scan';
import type { ContentStore } from './store';
import {
  ContentConflictError,
  logPost,
  postStatus,
  pullPost,
  pushPost,
  resolvePost,
  restorePost,
  type SyncContext,
} from './sync';

const POST: PostRef = 'posts/2026-12-07-errori-iva-due-volte';
const tmp = () => mkdtempSync(path.join(tmpdir(), 'reelkit-sync-'));

function setup(): { store: ContentStore; storeDir: string; a: SyncContext; b: SyncContext } {
  const storeDir = tmp();
  const store = createFsStore(storeDir);
  const ctx = (machine: string): SyncContext => ({
    store,
    contentDir: path.join(tmp(), 'content'),
    machine,
    author: 'Edoardo',
    now: () => new Date('2026-12-14T16:00:00Z'),
  });
  return { store, storeDir, a: ctx('pc-a'), b: ctx('pc-b') };
}

const dirOf = (ctx: SyncContext) => path.join(ctx.contentDir, ...POST.split('/'));
function write(ctx: SyncContext, file: string, body: string | Buffer): void {
  const abs = path.join(dirOf(ctx), ...file.split('/'));
  mkdirSync(path.dirname(abs), { recursive: true });
  writeFileSync(abs, body);
}
const read = (ctx: SyncContext, file: string) =>
  readFileSync(path.join(dirOf(ctx), ...file.split('/'))).toString();
const has = (ctx: SyncContext, file: string) =>
  existsSync(path.join(dirOf(ctx), ...file.split('/')));

function basePost(ctx: SyncContext): void {
  write(ctx, 'post.json', '{"title":"v1"}\n');
  write(ctx, 'script.json', '{"beats":1}\n');
  write(ctx, 'voice.wav', Buffer.from([0, 1, 2, 3]));
  write(ctx, 'out/reel.mp4', Buffer.from([9, 9, 9]));
  write(ctx, 'out/ig/01.jpg', Buffer.from([7]));
}

test('a post never pushed is new, and its first push is revision 000001 without parents', async () => {
  const { store, a } = setup();
  basePost(a);
  assert.equal((await postStatus(a, POST)).isNew, true);
  const { revision, uploaded } = await pushPost(a, POST, { message: 'first' });
  assert.match(revision ?? '', /^000001-[0-9a-z]{6}$/);
  assert.equal(uploaded, 5);
  const revs = await listRevisions(store, POST);
  const first = revs.get(revision!)!;
  assert.deepEqual(first.parents, []);
  assert.equal(first.machine, 'pc-a');
  assert.equal(first.message, 'first');
  assert.deepEqual(Object.keys(first.files).sort(), [
    'out/ig/01.jpg',
    'out/reel.mp4',
    'post.json',
    'script.json',
    'voice.wav',
  ]);
  const status = await postStatus(a, POST);
  assert.equal(status.isNew, false);
  assert.equal(status.behind, false);
  assert.deepEqual([status.added, status.changed, status.removed], [[], [], []]);
});

test('a second push with nothing changed writes nothing', async () => {
  const { store, a } = setup();
  basePost(a);
  await pushPost(a, POST, {});
  assert.deepEqual(await pushPost(a, POST, {}), {
    revision: null,
    uploaded: 0,
    forkedAfter: false,
  });
  assert.equal((await listRevisions(store, POST)).size, 1);
});

test('a push interrupted after its blobs uploads nothing again and writes one revision', async () => {
  const { store, a } = setup();
  basePost(a);
  for (const [rel, f] of Object.entries(await scanPost(dirOf(a)))) {
    await store.put(blobKey(f.sha256), readFileSync(path.join(dirOf(a), ...rel.split('/'))));
  }
  const { revision, uploaded } = await pushPost(a, POST, {});
  assert.equal(uploaded, 0);
  assert.ok(revision);
  assert.equal((await listRevisions(store, POST)).size, 1);
});

test('two PCs on the same base: the second push waits for a pull, the conflict is listed and kept', async () => {
  const { a, b } = setup();
  basePost(a);
  await pushPost(a, POST, {});
  await pullPost(b, POST, {});
  write(a, 'script.json', '{"beats":"from a"}\n');
  write(b, 'script.json', '{"beats":"from b"}\n');
  await pushPost(a, POST, { message: 'a edits' });
  await assert.rejects(
    () => pushPost(b, POST, {}),
    (err: unknown) => err instanceof ContentConflictError && /pull first/.test(err.message),
  );
  await assert.rejects(
    () => pullPost(b, POST, {}),
    (err: unknown) => err instanceof ContentConflictError && err.files.join() === 'script.json',
  );
  assert.equal(read(b, 'script.json'), '{"beats":"from b"}\n');
  await pullPost(b, POST, { theirs: true });
  assert.equal(read(b, 'script.json'), '{"beats":"from a"}\n');
  assert.equal((await postStatus(b, POST)).behind, false);
});

test('pull --ours keeps the local file and moves the base, so the next push records it', async () => {
  const { a, b } = setup();
  basePost(a);
  await pushPost(a, POST, {});
  await pullPost(b, POST, {});
  write(a, 'script.json', '{"beats":"from a"}\n');
  write(b, 'script.json', '{"beats":"from b"}\n');
  await pushPost(a, POST, {});
  const pulled = await pullPost(b, POST, { ours: true });
  assert.deepEqual(pulled.conflicts, ['script.json']);
  assert.equal(read(b, 'script.json'), '{"beats":"from b"}\n');
  const { revision } = await pushPost(b, POST, {});
  assert.match(revision ?? '', /^000003-/);
});

test('a fork is reported, refused without merge, and joined by push --merge', async () => {
  const { store, a } = setup();
  basePost(a);
  const first = (await pushPost(a, POST, {})).revision!;
  write(a, 'post.json', '{"title":"v2"}\n');
  await pushPost(a, POST, {});
  const revs = await listRevisions(store, POST);
  const twin = { ...revs.get(first)!, number: 2, parents: [first], machine: 'pc-x' };
  await store.put(revisionKey(POST, '000002-zzzzzz'), Buffer.from(JSON.stringify(twin)));
  const status = await postStatus(a, POST);
  assert.equal(status.forked, true);
  assert.equal(status.heads.length, 2);
  write(a, 'post.json', '{"title":"v3"}\n');
  await assert.rejects(() => pushPost(a, POST, {}), ContentConflictError);
  const merged = await pushPost(a, POST, { merge: true });
  const after = await listRevisions(store, POST);
  assert.equal(after.get(merged.revision!)!.parents.length, 2);
  assert.equal(after.get(merged.revision!)!.number, 3);
  assert.deepEqual(headsOf(after), [merged.revision]);
});

test('pull --from picks one head of a fork by name', async () => {
  const { store, a, b } = setup();
  basePost(a);
  const first = (await pushPost(a, POST, {})).revision!;
  const revs = await listRevisions(store, POST);
  write(a, 'post.json', '{"title":"v2"}\n');
  const second = (await pushPost(a, POST, {})).revision!;
  const twin = { ...revs.get(first)!, number: 2, parents: [first] };
  await store.put(revisionKey(POST, '000002-zzzzzz'), Buffer.from(JSON.stringify(twin)));
  await assert.rejects(() => pullPost(b, POST, {}), ContentConflictError);
  await pullPost(b, POST, { from: second });
  assert.equal(read(b, 'post.json'), '{"title":"v2"}\n');
  await assert.rejects(() => pullPost(b, POST, { from: '2' }), /fork/);
});

test('restore brings back an earlier revision of a file, byte for byte, as a local change', async () => {
  const { a } = setup();
  basePost(a);
  await pushPost(a, POST, {});
  write(a, 'script.json', '{"beats":2}\n');
  await pushPost(a, POST, {});
  assert.deepEqual(await restorePost(a, POST, '1', ['script.json']), ['script.json']);
  assert.equal(read(a, 'script.json'), '{"beats":1}\n');
  assert.deepEqual((await postStatus(a, POST)).changed, ['script.json']);
  const log = await logPost(a, POST);
  assert.equal(log.length, 2);
  assert.deepEqual(log[0]!.changed, ['script.json']);
  assert.equal(log[1]!.revision.number, 1);
});

test('a file deleted on one PC disappears from the other after push and pull', async () => {
  const { a, b } = setup();
  basePost(a);
  await pushPost(a, POST, {});
  await pullPost(b, POST, {});
  rmSync(path.join(dirOf(a), 'out', 'ig', '01.jpg'));
  await pushPost(a, POST, {});
  const pulled = await pullPost(b, POST, {});
  assert.deepEqual(pulled.deleted, ['out/ig/01.jpg']);
  assert.equal(has(b, 'out/ig/01.jpg'), false);
});

test('a push that drops an input, or empties the post, is refused without allowRemovals', async () => {
  const { a } = setup();
  basePost(a);
  await pushPost(a, POST, {});
  rmSync(path.join(dirOf(a), 'post.json'));
  await assert.rejects(() => pushPost(a, POST, {}), /allow-removals/);
  rmSync(dirOf(a), { recursive: true });
  await assert.rejects(() => pushPost(a, POST, {}), /allow-removals/);
  write(a, 'post.json', '{"title":"v1"}\n');
  const { revision } = await pushPost(a, POST, { allowRemovals: true });
  assert.ok(revision);
});

test('the first pull into a copied folder adopts what matches and lists what differs', async () => {
  const { a, b } = setup();
  basePost(a);
  await pushPost(a, POST, {});
  mkdirSync(path.dirname(dirOf(b)), { recursive: true });
  cpSync(dirOf(a), dirOf(b), { recursive: true });
  write(b, 'script.json', '{"beats":"edited"}\n');
  write(b, 'out/reel.mp4', Buffer.from([1, 1, 1]));
  write(b, 'notes.txt', 'mine');
  await assert.rejects(
    () => pullPost(b, POST, {}),
    (err: unknown) =>
      err instanceof ContentConflictError && err.files.join() === 'out/reel.mp4,script.json',
  );
  assert.equal(read(b, 'script.json'), '{"beats":"edited"}\n');
  await pullPost(b, POST, { theirs: true });
  assert.equal(read(b, 'script.json'), '{"beats":1}\n');
  assert.equal(read(b, 'notes.txt'), 'mine');
  assert.deepEqual((await postStatus(b, POST)).added, ['notes.txt']);
});

test('a pull into a content folder that does not exist yet creates it', async () => {
  const { a, b } = setup();
  basePost(a);
  await pushPost(a, POST, {});
  assert.equal(existsSync(b.contentDir), false);
  const pulled = await pullPost(b, POST, {});
  assert.equal(pulled.written.length, 5);
  assert.equal(read(b, 'post.json'), '{"title":"v1"}\n');
});

test('a crafted revision whose file path leaves the post folder is refused, nothing written', async () => {
  const { store, a, b } = setup();
  basePost(a);
  const first = (await pushPost(a, POST, {})).revision!;
  const files = await scanPost(dirOf(a));
  const crafted = {
    ...(await listRevisions(store, POST)).get(first)!,
    number: 2,
    parents: [first],
    files: { ...files, '../../escaped.txt': files['post.json']! },
  };
  await store.put(revisionKey(POST, '000002-evil00'), Buffer.from(JSON.stringify(crafted)));
  await assert.rejects(() => pullPost(b, POST, {}));
  assert.equal(existsSync(path.join(b.contentDir, 'escaped.txt')), false);
  assert.equal(existsSync(path.join(b.contentDir, '..', 'escaped.txt')), false);
});

test('a corrupted blob stops the pull before anything is written', async () => {
  const { storeDir, a, b } = setup();
  basePost(a);
  await pushPost(a, POST, {});
  const files = await scanPost(dirOf(a));
  const key = blobKey(files['post.json']!.sha256);
  writeFileSync(path.join(storeDir, ...key.split('/')), 'tampered');
  await assert.rejects(() => pullPost(b, POST, {}), /sha256/i);
  assert.equal(existsSync(dirOf(b)), false);
});

test('resolvePost finds a post or an ad here, or only in the bucket, and refuses an unknown id', async () => {
  const { a, b } = setup();
  const AD: PostRef = 'ads/2026-12-03-meta-autofatture-in-azienda';
  const adDir = path.join(a.contentDir, 'ads', '2026-12-03-meta-autofatture-in-azienda');
  mkdirSync(adDir, { recursive: true });
  writeFileSync(path.join(adDir, 'post.json'), '{"format":"ad"}\n');
  await pushPost(a, AD, {});
  basePost(a);
  assert.equal(await resolvePost(a, '2026-12-03-meta-autofatture-in-azienda'), AD);
  assert.equal(await resolvePost(a, '2026-12-07-errori-iva-due-volte'), POST);
  assert.equal(await resolvePost(b, '2026-12-03-meta-autofatture-in-azienda'), AD);
  await assert.rejects(() => resolvePost(b, '2026-12-07-errori-iva-due-volte'), /no post/);
  await assert.rejects(() => resolvePost(b, '../evil'), /not a post id/);
});
