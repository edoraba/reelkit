import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type { LinkedIn, Post } from '@reelkit/schema';
import { publishedFields, redoFieldsOf } from './fields';
import { canonicalJson, fieldHash } from './hash';

const root = mkdtempSync(path.join(tmpdir(), 'reelkit-redo-fields-'));
const dirOf = (id: string) => path.join(root, id);

function files(id: string, names: string[]): void {
  for (const name of names) {
    const file = path.join(dirOf(id), ...name.split('/'));
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, name);
  }
}

function post(over: Partial<Post>): Post {
  return {
    id: '2026-12-16-sample-post',
    date: '2026-12-16',
    status: 'ready-for-review',
    format: 'reel',
    goal: 'signup',
    rubric: 'Rubrica di prova',
    title: 'Titolo di prova',
    caption: 'Didascalia di prova.',
    hashtags: ['#uno', '#due'],
    sourceLine: 'Fonte: prova',
    sources: [
      { title: 'Pagina uno', url: 'https://example.com/uno', checked: '2026-12-01' },
      { title: 'Pagina due', url: 'https://example.com/due', checked: '2026-12-02' },
    ],
    ...over,
  };
}

test('fieldHash and canonicalJson match Redo', () => {
  assert.equal(fieldHash(null), '74234e98afe7498fb5daf1f36ac2d78acc339464f950703b8c019892f982b90b');
  assert.equal(fieldHash([]), '4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945');
  assert.equal(
    fieldHash(['instagram', 'tiktok']),
    'a2003c45f656236d5109d718b5938f3e3b957ed8cf88f136a2498cc82b52e837',
  );
  assert.equal(fieldHash(undefined), fieldHash(null));
  assert.equal(canonicalJson({ b: 1, a: [{ d: 2, c: undefined }] }), '{"a":[{"d":2}],"b":1}');
});

test('a reel maps to the reel type with its video, cover and channels', () => {
  const p = post({});
  files(p.id, ['out/publish.mp4', 'out/cover.jpg']);
  const r = redoFieldsOf({ post: p, linkedin: null, dirOf, warnings: ['first', 'second'] });
  assert.equal(r.type, 'reel');
  const v = (k: string) => r.fields[k]?.value;
  assert.equal(v('title'), 'Titolo di prova');
  assert.equal(v('caption'), 'Didascalia di prova.');
  assert.deepEqual(v('hashtags'), [
    { _key: 'k0', tag: '#uno' },
    { _key: 'k1', tag: '#due' },
  ]);
  assert.equal(v('sourceLine'), 'Fonte: prova');
  assert.equal(v('reelkitId'), p.id);
  assert.equal(v('rubric'), 'Rubrica di prova');
  assert.equal(v('goal'), 'signup');
  assert.equal(v('suggestedDate'), '2026-12-16T00:00:00+01:00');
  assert.deepEqual(r.fields.sources, {
    format: 'markdown',
    value:
      '- [Pagina uno](https://example.com/uno), 2026-12-01\n' +
      '- [Pagina due](https://example.com/due), 2026-12-02',
  });
  assert.deepEqual(r.fields.reviewNotes, { format: 'markdown', value: '- first\n- second' });
  assert.equal(r.fields.title?.format, 'json');
  assert.equal('audience' in r.fields, false);
  assert.deepEqual(r.media, [
    { field: 'video', files: [path.join(dirOf(p.id), 'out', 'publish.mp4')], many: false },
    { field: 'cover', files: [path.join(dirOf(p.id), 'out', 'cover.jpg')], many: false },
  ]);
  assert.deepEqual(r.createOnly, { channels: { format: 'json', value: ['instagram', 'tiktok'] } });
});

test('a summer date takes the summer offset, a missing source line is null, no warnings is empty', () => {
  const p = post({ id: '2026-07-01-summer-post', date: '2026-07-01', sourceLine: undefined });
  const r = redoFieldsOf({ post: p, linkedin: null, dirOf, warnings: [] });
  assert.equal(r.fields.suggestedDate?.value, '2026-07-01T00:00:00+02:00');
  assert.equal(r.fields.sourceLine?.value, null);
  assert.deepEqual(r.fields.reviewNotes, { format: 'markdown', value: '' });
});

test('a carousel sends its Instagram and TikTok slides in order', () => {
  const p = post({ id: '2026-12-17-sample-carousel', format: 'carousel' });
  files(p.id, ['out/ig/02.jpg', 'out/ig/01.jpg', 'out/ig/notes.txt', 'out/tiktok/01.jpg']);
  const r = redoFieldsOf({ post: p, linkedin: null, dirOf, warnings: [] });
  assert.equal(r.type, 'carousel');
  const out = path.join(dirOf(p.id), 'out');
  assert.deepEqual(r.media, [
    {
      field: 'slides',
      files: [path.join(out, 'ig', '01.jpg'), path.join(out, 'ig', '02.jpg')],
      many: true,
    },
    { field: 'slidesTiktok', files: [path.join(out, 'tiktok', '01.jpg')], many: true },
  ]);
  assert.deepEqual(r.createOnly, { channels: { format: 'json', value: ['instagram', 'tiktok'] } });
});

function linkedinPost(id: string): Post {
  return post({
    id,
    format: 'linkedin',
    rubric: undefined,
    audience: 'pmi',
    goal: 'recommend',
    hashtags: ['#uno'],
  });
}

test('a LinkedIn post of images has its audience and no rubric or channels', () => {
  const p = linkedinPost('2026-12-18-sample-images');
  files(p.id, ['out/linkedin/01.jpg', 'out/linkedin/02.jpg']);
  const li: LinkedIn = { postId: p.id, as: 'images', slides: [] as never };
  const r = redoFieldsOf({ post: p, linkedin: li, dirOf, warnings: [] });
  assert.equal(r.type, 'linkedin');
  assert.equal(r.fields.audience?.value, 'pmi');
  assert.equal('rubric' in r.fields, false);
  assert.deepEqual(r.createOnly, {});
  const out = path.join(dirOf(p.id), 'out', 'linkedin');
  assert.deepEqual(r.media, [
    { field: 'images', files: [path.join(out, '01.jpg'), path.join(out, '02.jpg')], many: true },
  ]);
});

test('a LinkedIn document sends its PDF and first page', () => {
  const p = linkedinPost('2026-12-18-sample-document');
  const li: LinkedIn = { postId: p.id, as: 'document', slides: [] as never };
  const r = redoFieldsOf({ post: p, linkedin: li, dirOf, warnings: [] });
  const out = path.join(dirOf(p.id), 'out');
  assert.deepEqual(r.media, [
    { field: 'document', files: [path.join(out, 'linkedin.pdf')], many: false },
    { field: 'thumbnail', files: [path.join(out, 'linkedin', '01.jpg')], many: false },
  ]);
});

test("a LinkedIn reuse sends the other post's files", () => {
  const p = linkedinPost('2026-12-18-sample-reuse');
  const video = redoFieldsOf({
    post: p,
    linkedin: { postId: p.id, reuse: { post: '2026-12-01-some-reel', media: 'video' } },
    dirOf,
    warnings: [],
  });
  assert.deepEqual(video.media, [
    {
      field: 'video',
      files: [path.join(dirOf('2026-12-01-some-reel'), 'out', 'publish.mp4')],
      many: false,
    },
  ]);
  const doc = redoFieldsOf({
    post: p,
    linkedin: { postId: p.id, reuse: { post: '2026-12-01-some-carousel', media: 'document' } },
    dirOf,
    warnings: [],
  });
  const out = path.join(dirOf('2026-12-01-some-carousel'), 'out');
  assert.deepEqual(doc.media, [
    { field: 'document', files: [path.join(out, 'linkedin.pdf')], many: false },
    { field: 'thumbnail', files: [path.join(out, 'ig', '01.jpg')], many: false },
  ]);
});

test('a LinkedIn post of text only has no media', () => {
  const p = linkedinPost('2026-12-18-sample-text');
  const r = redoFieldsOf({ post: p, linkedin: null, dirOf, warnings: [] });
  assert.deepEqual(r.media, []);
  for (const f of ['images', 'document', 'thumbnail', 'video']) {
    assert.deepEqual(r.fields[f], { format: 'json', value: null }, f);
  }
});

test('a LinkedIn post clears the media fields of the kinds it does not use', () => {
  const p = linkedinPost('2026-12-18-sample-clear');
  const r = redoFieldsOf({
    post: p,
    linkedin: { postId: p.id, as: 'document', slides: [] as never },
    dirOf,
    warnings: [],
  });
  assert.deepEqual(r.fields.images, { format: 'json', value: null });
  assert.deepEqual(r.fields.video, { format: 'json', value: null });
  assert.equal('document' in r.fields, false);
  assert.equal('thumbnail' in r.fields, false);
});

test('the published fields: texts and media, and the title but on a reel', () => {
  const reel = redoFieldsOf({ post: post({}), linkedin: null, dirOf, warnings: [] });
  assert.deepEqual(publishedFields(reel).sort(), [
    'caption',
    'cover',
    'hashtags',
    'sourceLine',
    'video',
  ]);
  const carousel = redoFieldsOf({
    post: post({ id: '2026-12-17-sample-carousel', format: 'carousel' }),
    linkedin: null,
    dirOf,
    warnings: [],
  });
  assert.ok(publishedFields(carousel).includes('title'));
  assert.ok(publishedFields(carousel).includes('slidesTiktok'));
  const text = redoFieldsOf({
    post: linkedinPost('2026-12-18-sample-text'),
    linkedin: null,
    dirOf,
    warnings: [],
  });
  assert.deepEqual(publishedFields(text).sort(), [
    'caption',
    'document',
    'hashtags',
    'images',
    'sourceLine',
    'thumbnail',
    'title',
    'video',
  ]);
});

test('an ad never goes to Redo', () => {
  assert.throws(
    () => redoFieldsOf({ post: post({ format: 'ad' }), linkedin: null, dirOf, warnings: [] }),
    /an ad never goes to Redo/,
  );
});
