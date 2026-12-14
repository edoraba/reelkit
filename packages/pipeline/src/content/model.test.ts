import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createFsStore } from './fs-store';
import { readRecord, writeRecord } from './record';
import { headsOf, Revision, revisionName, type Revision as RevisionT } from './revision';
import { localPosts, scanPost } from './scan';

const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');
const tmp = () => mkdtempSync(path.join(tmpdir(), 'reelkit-content-'));

function rev(number: number, parents: string[]): RevisionT {
  return {
    post: 'posts/p',
    number,
    parents,
    createdAt: '2026-12-14T00:00:00.000Z',
    machine: 'm',
    author: 'a',
    message: '',
    files: {},
  };
}

test('headsOf: a chain has one head, a fork two, nothing none', () => {
  const chain = new Map([
    ['a', rev(1, [])],
    ['b', rev(2, ['a'])],
    ['c', rev(3, ['b'])],
  ]);
  assert.deepEqual(headsOf(chain), ['c']);
  const fork = new Map([
    ['a', rev(1, [])],
    ['c', rev(2, ['a'])],
    ['b', rev(2, ['a'])],
  ]);
  assert.deepEqual(headsOf(fork), ['b', 'c']);
  assert.deepEqual(headsOf(new Map()), []);
});

test('revisionName: zero-padded number and a random suffix', () => {
  assert.match(revisionName(7), /^000007-[0-9a-z]{6}$/);
  assert.notEqual(revisionName(7), revisionName(7));
});

test('scanPost: forward-slash keys, review folders and temporary files left out', () => {
  const dir = tmp();
  mkdirSync(path.join(dir, 'out', 'ig'), { recursive: true });
  mkdirSync(path.join(dir, 'review'), { recursive: true });
  writeFileSync(path.join(dir, 'post.json'), '{}\n');
  writeFileSync(path.join(dir, 'out', 'ig', '01.jpg'), Buffer.from([1, 2, 3]));
  writeFileSync(path.join(dir, 'review', 'f.png'), 'x');
  writeFileSync(path.join(dir, 'out', 'x.tmp.mp4'), 'x');
  return scanPost(dir).then((files) => {
    assert.deepEqual(Object.keys(files).sort(), ['out/ig/01.jpg', 'post.json']);
    assert.deepEqual(files['post.json'], { sha256: sha('{}\n'), size: 3 });
    assert.deepEqual(files['out/ig/01.jpg'], { sha256: sha(Buffer.from([1, 2, 3])), size: 3 });
  });
});

test('scanPost of a missing folder is empty', async () => {
  assert.deepEqual(await scanPost(path.join(tmp(), 'nope')), {});
});

test('localPosts: the folders of posts/ and ads/ that hold a post.json', () => {
  const root = tmp();
  for (const p of ['posts/a', 'posts/b', 'ads/c', 'posts/empty'])
    mkdirSync(path.join(root, p), { recursive: true });
  for (const p of ['posts/a', 'posts/b', 'ads/c'])
    writeFileSync(path.join(root, p, 'post.json'), '{}');
  assert.deepEqual(localPosts(root), ['ads/c', 'posts/a', 'posts/b']);
  assert.deepEqual(localPosts(path.join(root, 'nope')), []);
});

test('Revision refuses an unknown key and a post outside posts/ and ads/', () => {
  assert.equal(Revision.parse(rev(1, [])).number, 1);
  assert.throws(() => Revision.parse({ ...rev(1, []), extra: 1 }));
  assert.throws(() => Revision.parse({ ...rev(1, []), post: 'other/p' }));
  assert.throws(() => Revision.parse({ ...rev(1, []), post: 'posts/a/b' }));
});

test('Revision refuses file paths and post ids that could leave the post folder', () => {
  const entry = { sha256: sha('x'), size: 1 };
  for (const bad of [
    '../evil',
    'out/../../evil',
    '/abs',
    'C:/x',
    'a\\b',
    './a',
    'a//b',
    '',
    'a\0b',
  ])
    assert.throws(() => Revision.parse({ ...rev(1, []), files: { [bad]: entry } }), bad);
  for (const bad of ['posts/..', 'posts/.', 'ads/a\\..'])
    assert.throws(() => Revision.parse({ ...rev(1, []), post: bad }), bad);
  assert.equal(Revision.parse({ ...rev(1, []), files: { 'out/ig/01.jpg': entry } }).number, 1);
});

test('readRecord without .sync.json is empty, and a written record reads back', () => {
  const root = tmp();
  assert.deepEqual(readRecord(root), { version: 1, posts: {} });
  const record = {
    version: 1 as const,
    posts: {
      'posts/a': { base: '000001-abcdef', files: { 'post.json': { sha256: sha('x'), size: 1 } } },
    },
  };
  writeRecord(root, record);
  assert.deepEqual(readRecord(root), record);
});

test('readRecord of a damaged .sync.json is empty (read as a first pull)', () => {
  const root = tmp();
  writeFileSync(path.join(root, '.sync.json'), '{ not json');
  assert.deepEqual(readRecord(root), { version: 1, posts: {} });
});

test('the folder store lists, reads and writes, and never overwrites', async () => {
  const store = createFsStore(tmp());
  await store.put('blobs/ab/abc', Buffer.from('hi'));
  await store.put('revisions/posts/a/000001-x.json', Buffer.from('{}'));
  assert.equal(await store.has('blobs/ab/abc'), true);
  assert.equal(await store.has('blobs/ab/nope'), false);
  assert.equal((await store.get('blobs/ab/abc')).toString(), 'hi');
  assert.deepEqual(await store.list('revisions/'), ['revisions/posts/a/000001-x.json']);
  await assert.rejects(() => store.put('blobs/ab/abc', Buffer.from('again')));
});
