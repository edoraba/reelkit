import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type { Post } from '@reelkit/schema';
import { RedoError, type RedoApi, type RedoAsset, type RedoDocument } from './client';
import { redoFieldsOf, type FieldValue, type PostForRedo } from './fields';
import { fieldHash, sha256 } from './hash';
import { redoPush, type PushOptions, type RedoRecord } from './push';

const REEL_FIELDS = [
  'title',
  'video',
  'cover',
  'caption',
  'hashtags',
  'sourceLine',
  'channels',
  'captionInstagram',
  'captionTiktok',
  'sources',
  'reviewNotes',
  'suggestedDate',
  'reelkitId',
  'rubric',
  'goal',
];
const WRITES = /^(create|write|presign|upload|complete|changesMade)/;

interface Doc {
  id: string;
  type: string;
  status: string;
  data: Record<string, unknown>;
  review: { open: boolean; note: string | null };
}

/** An in-memory Redo: field hashes, ifHash and 409s, locked documents, assets deduplicated. */
class FakeRedo implements RedoApi {
  docs = new Map<string, Doc>();
  assets = new Map<string, RedoAsset & { sha: string }>();
  uploads = new Map<string, Buffer>();
  calls: string[] = [];
  ifHashes: Record<string, string | undefined> = {};
  /** A write that fails before Redo saves it, or after (the answer is lost). */
  failBefore = new Set<string>();
  failAfter = new Set<string>();
  private n = 0;

  writes(): string[] {
    return this.calls.filter((c) => WRITES.test(c));
  }
  private view(d: Doc): RedoDocument {
    const data = structuredClone(d.data);
    const hashes = Object.fromEntries(REEL_FIELDS.map((f) => [f, fieldHash(data[f])]));
    return { id: d.id, type: d.type, status: d.status, data, hashes, review: { ...d.review } };
  }
  async typeFields(type: string) {
    this.calls.push('typeFields');
    return type === 'reel' ? REEL_FIELDS : [];
  }
  async listDocuments(type: string) {
    this.calls.push('list');
    return [...this.docs.values()]
      .filter((d) => d.type === type)
      .map((d) => ({ id: d.id, status: d.status }));
  }
  async getDocument(id: string) {
    this.calls.push('get');
    const d = this.docs.get(id);
    if (!d) throw new RedoError('Document not found', 404);
    return this.view(d);
  }
  async createDocument(type: string, data: Record<string, unknown>) {
    this.calls.push('create');
    const d: Doc = {
      id: `doc-${++this.n}`,
      type,
      status: 'draft',
      data: structuredClone(data),
      review: { open: false, note: null },
    };
    this.docs.set(d.id, d);
    return this.view(d);
  }
  async writeField(id: string, field: string, v: FieldValue, ifHash?: string) {
    this.calls.push(`write:${field}`);
    this.ifHashes[field] = ifHash;
    const d = this.docs.get(id)!;
    if (d.status !== 'draft' && d.status !== 'withdrawn') {
      throw new RedoError('It is scheduled or online', 409);
    }
    if (this.failBefore.has(field)) throw new Error(`network down before ${field}`);
    const hash = fieldHash(d.data[field]);
    if (ifHash && ifHash !== hash) {
      throw new RedoError('This field changed since you read it', 409, 'field_changed', {
        field,
        value: d.data[field] ?? null,
        hash,
      });
    }
    // A rich text is saved as Portable Text, never as the markdown sent.
    d.data[field] =
      v.format === 'markdown'
        ? v.value === ''
          ? []
          : [{ _type: 'block', _key: 'b0', children: [{ _type: 'span', text: v.value }] }]
        : structuredClone(v.value);
    if (this.failAfter.has(field)) throw new Error(`answer lost after ${field}`);
    return { doc: this.view(d), hash: fieldHash(d.data[field]) };
  }
  async presign(filename: string) {
    this.calls.push('presign');
    const assetId = `asset-${++this.n}-${filename}`;
    return { assetId, uploadUrl: `mem://${assetId}` };
  }
  async upload(url: string, bytes: Buffer) {
    this.calls.push('upload');
    this.uploads.set(url.replace('mem://', ''), bytes);
  }
  async complete(assetId: string) {
    this.calls.push('complete');
    const sha = sha256(this.uploads.get(assetId)!);
    const same = [...this.assets.values()].find((a) => a.sha === sha);
    if (same) return { id: same.id, status: same.status };
    this.assets.set(assetId, { id: assetId, status: 'ready', sha });
    return { id: assetId, status: 'ready' };
  }
  async getAsset(id: string) {
    this.calls.push('getAsset');
    const a = this.assets.get(id);
    return a ? { id: a.id, status: a.status } : null;
  }
  async changesMade(id: string) {
    this.calls.push('changesMade');
    this.docs.get(id)!.review = { open: false, note: null };
  }
}

const ID = '2026-12-16-sample-reel';

function setup(over: Partial<Post> = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'reelkit-redo-push-'));
  const dirOf = (id: string) => path.join(root, id);
  const out = path.join(dirOf(ID), 'out');
  mkdirSync(out, { recursive: true });
  writeFileSync(path.join(out, 'publish.mp4'), 'video bytes');
  writeFileSync(path.join(out, 'cover.jpg'), 'cover bytes');
  let post: Post = {
    id: ID,
    date: '2026-12-16',
    status: 'ready-for-review',
    format: 'reel',
    goal: 'signup',
    rubric: 'Rubrica',
    title: 'Titolo',
    caption: 'Didascalia.',
    hashtags: ['#uno', '#due', '#tre'],
    sourceLine: 'Fonte: prova',
    sources: [{ title: 'Pagina', url: 'https://example.com/p', checked: '2026-12-01' }],
    ...over,
  };
  const saved: RedoRecord[] = [];
  const lines: string[] = [];
  const opts = (o: Partial<PushOptions> = {}): PushOptions => ({
    dryRun: false,
    force: false,
    now: () => new Date('2026-12-15T10:00:00Z'),
    save: (r) => saved.push(structuredClone(r)),
    log: (l) => lines.push(l),
    ...o,
  });
  const prepared = (): PostForRedo => redoFieldsOf({ post, linkedin: null, dirOf, warnings: [] });
  const edit = (o: Partial<Post>) => {
    post = { ...post, ...o };
  };
  const last = () => saved.at(-1);
  return { redo: new FakeRedo(), out, opts, prepared, edit, saved, last, lines };
}

test('creates a draft with its media and records every field', async () => {
  const t = setup();
  const r = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: undefined },
    t.opts(),
  );
  assert.equal(r.outcome, 'created');
  assert.equal(r.uploaded, 2);
  const doc = t.redo.docs.get(r.documentId!)!;
  assert.equal(doc.data.reelkitId, ID);
  assert.deepEqual(doc.data.channels, ['instagram', 'tiktok']);
  assert.equal(typeof doc.data.video, 'string');
  assert.equal(t.redo.assets.get(doc.data.cover as string)?.sha, sha256('cover bytes'));
  assert.ok(Array.isArray(doc.data.sources) && doc.data.sources.length === 1);
  const rec = t.last()!;
  assert.equal(rec.documentId, doc.id);
  assert.equal(rec.pushedAt, '2026-12-15T10:00:00.000Z');
  const fields = [...Object.keys(t.prepared().fields), 'video', 'cover'].sort();
  assert.deepEqual(Object.keys(rec.fields).sort(), fields);
  for (const f of fields) assert.equal(rec.fields[f]!.hash, fieldHash(doc.data[f]), f);
  assert.equal('channels' in rec.fields, false);
  assert.equal(Object.keys(rec.assets).length, 2);
});

test('a second push of the same post uploads and writes nothing', async () => {
  const t = setup();
  await redoPush(t.redo, { postId: ID, prepared: t.prepared(), record: undefined }, t.opts());
  t.redo.calls = [];
  const saves = t.saved.length;
  const r = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: t.last() },
    t.opts(),
  );
  assert.equal(r.outcome, 'unchanged');
  assert.deepEqual(t.redo.writes(), []);
  assert.equal(r.uploaded, 0);
  assert.equal(t.saved.length, saves);
});

test('a changed caption is written with ifHash of the recorded hash', async () => {
  const t = setup();
  await redoPush(t.redo, { postId: ID, prepared: t.prepared(), record: undefined }, t.opts());
  const before = t.last()!;
  t.edit({ caption: 'Nuova didascalia.' });
  t.redo.calls = [];
  const r = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: before },
    t.opts(),
  );
  assert.equal(r.outcome, 'updated');
  assert.deepEqual(r.written, ['caption']);
  assert.deepEqual(t.redo.writes(), ['write:caption']);
  assert.equal(t.redo.ifHashes.caption, before.fields.caption!.hash);
  assert.equal(t.redo.docs.get(r.documentId!)!.data.caption, 'Nuova didascalia.');
  assert.equal(t.last()!.fields.caption!.hash, fieldHash('Nuova didascalia.'));
});

test('a field a person changed is a conflict and nothing is written', async () => {
  const t = setup();
  const c = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: undefined },
    t.opts(),
  );
  const before = t.last()!;
  t.redo.docs.get(c.documentId!)!.data.caption = 'Scritta da una persona.';
  t.edit({ caption: 'Nuova didascalia.', title: 'Nuovo titolo' });
  writeFileSync(path.join(t.out, 'cover.jpg'), 'new cover bytes');
  t.redo.calls = [];
  const r = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: before },
    t.opts(),
  );
  assert.equal(r.outcome, 'conflict');
  assert.deepEqual(r.conflicts, ['caption']);
  assert.deepEqual(t.redo.writes(), []);
  assert.ok(t.lines.some((l) => l.includes('Scritta da una persona.')));
  assert.ok(t.lines.some((l) => l.includes('Nuova didascalia.')));
  assert.equal(t.redo.docs.get(c.documentId!)!.data.caption, 'Scritta da una persona.');
});

test("--force writes over a person's change", async () => {
  const t = setup();
  const c = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: undefined },
    t.opts(),
  );
  const before = t.last()!;
  t.redo.docs.get(c.documentId!)!.data.caption = 'Scritta da una persona.';
  const r = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: before },
    t.opts({ force: true }),
  );
  assert.equal(r.outcome, 'updated');
  assert.deepEqual(r.written, ['caption']);
  assert.equal(t.redo.ifHashes.caption, fieldHash('Scritta da una persona.'));
  assert.equal(t.redo.docs.get(c.documentId!)!.data.caption, 'Didascalia.');
});

for (const status of ['scheduled', 'published']) {
  test(`a ${status} document is locked: no upload, no write, differences listed`, async () => {
    const t = setup();
    const c = await redoPush(
      t.redo,
      { postId: ID, prepared: t.prepared(), record: undefined },
      t.opts(),
    );
    const before = t.last()!;
    const doc = t.redo.docs.get(c.documentId!)!;
    doc.status = status;
    doc.data.caption = 'Scritta da una persona.';
    t.edit({ title: 'Nuovo titolo' });
    writeFileSync(path.join(t.out, 'publish.mp4'), 'new video bytes');
    t.redo.calls = [];
    const r = await redoPush(
      t.redo,
      { postId: ID, prepared: t.prepared(), record: before },
      t.opts(),
    );
    assert.equal(r.outcome, 'locked');
    assert.equal(r.status, status);
    assert.deepEqual(t.redo.writes(), []);
    assert.deepEqual([...r.differs].sort(), ['caption', 'title']);
    assert.ok(t.lines.some((l) => l.includes(status)));
  });
}

test('a document found by its reelkitId adopts equal fields and writes empty ones', async () => {
  const t = setup();
  const p = t.prepared();
  t.redo.docs.set('loaded', {
    id: 'loaded',
    type: 'reel',
    status: 'draft',
    data: { reelkitId: ID, title: 'Titolo', caption: null, sources: [] },
    review: { open: false, note: null },
  });
  const r = await redoPush(t.redo, { postId: ID, prepared: p, record: undefined }, t.opts());
  assert.equal(r.outcome, 'updated');
  assert.equal(r.documentId, 'loaded');
  assert.ok(r.written.includes('caption'));
  assert.ok(r.written.includes('sources'));
  assert.ok(r.written.includes('video'));
  assert.equal(r.written.includes('title'), false);
  assert.equal(r.written.includes('reelkitId'), false);
  assert.equal(t.last()!.fields.title!.hash, fieldHash('Titolo'));
  assert.equal(t.redo.calls.includes('create'), false);
});

test('a field never written by reelkit that differs in Redo is a conflict', async () => {
  const t = setup();
  t.redo.docs.set('loaded', {
    id: 'loaded',
    type: 'reel',
    status: 'draft',
    data: { reelkitId: ID, goal: 'inform', sources: [{ _type: 'block', _key: 'x' }] },
    review: { open: false, note: null },
  });
  const r = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: undefined },
    t.opts(),
  );
  assert.equal(r.outcome, 'conflict');
  assert.deepEqual([...r.conflicts].sort(), ['goal', 'sources']);
  assert.deepEqual(t.redo.writes(), []);
});

test('a push stopped after a write resumes without a conflict', async () => {
  const t = setup();
  await redoPush(t.redo, { postId: ID, prepared: t.prepared(), record: undefined }, t.opts());
  t.edit({ title: 'Nuovo titolo', caption: 'Nuova didascalia.', hashtags: ['#quattro'] });
  t.redo.failAfter.add('caption'); // Redo saved it, reelkit never heard back
  await assert.rejects(
    redoPush(t.redo, { postId: ID, prepared: t.prepared(), record: t.last() }, t.opts()),
    /answer lost/,
  );
  assert.equal(t.last()!.fields.title!.hash, fieldHash('Nuovo titolo'));
  t.redo.failAfter.clear();
  t.redo.calls = [];
  const r = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: t.last() },
    t.opts(),
  );
  assert.equal(r.outcome, 'updated');
  assert.deepEqual(r.conflicts, []);
  assert.deepEqual(r.written, ['hashtags']);
  assert.equal(t.last()!.fields.caption!.hash, fieldHash('Nuova didascalia.'));
});

test('a missing media file stops before any call that writes', async () => {
  const t = setup();
  rmSync(path.join(t.out, 'cover.jpg'));
  await assert.rejects(
    redoPush(t.redo, { postId: ID, prepared: t.prepared(), record: undefined }, t.opts()),
    /cover\.jpg/,
  );
  assert.deepEqual(t.redo.writes(), []);
  assert.equal(t.saved.length, 0);
});

test('an open request for changes is closed after a write', async () => {
  const t = setup();
  const c = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: undefined },
    t.opts(),
  );
  const doc = t.redo.docs.get(c.documentId!)!;
  doc.review = { open: true, note: 'Accorcia la didascalia' };
  t.redo.calls = [];
  const same = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: t.last() },
    t.opts(),
  );
  assert.equal(same.outcome, 'unchanged');
  assert.equal(t.redo.calls.includes('changesMade'), false);
  assert.ok(t.lines.some((l) => l.includes('Accorcia la didascalia')));
  assert.ok(t.lines.some((l) => /stays open/.test(l)));
  t.edit({ caption: 'Corta.' });
  const r = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: t.last() },
    t.opts(),
  );
  assert.deepEqual(r.written, ['caption']);
  assert.deepEqual(t.redo.calls.slice(-2), ['write:caption', 'changesMade']);
  assert.equal(doc.review.open, false);
});

test('a dry run calls nothing that writes and never saves', async () => {
  const t = setup();
  const created = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: undefined },
    t.opts({ dryRun: true }),
  );
  assert.equal(created.outcome, 'created');
  assert.equal(created.documentId, null);
  assert.deepEqual(t.redo.writes(), []);
  assert.equal(t.saved.length, 0);
  assert.ok(t.lines.some((l) => /would create/.test(l)));
  const c = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: undefined },
    t.opts(),
  );
  const rec = t.last()!;
  const saves = t.saved.length;
  t.edit({ caption: 'Nuova didascalia.' });
  writeFileSync(path.join(t.out, 'cover.jpg'), 'new cover bytes');
  t.redo.calls = [];
  const r = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: rec },
    t.opts({ dryRun: true }),
  );
  assert.equal(r.outcome, 'updated');
  assert.equal(r.documentId, c.documentId);
  assert.deepEqual([...r.written].sort(), ['caption', 'cover']);
  assert.deepEqual(t.redo.writes(), []);
  assert.equal(t.saved.length, saves);
});

test('an asset Redo already had is reused from complete', async () => {
  const t = setup();
  t.redo.assets.set('old-cover', { id: 'old-cover', status: 'ready', sha: sha256('cover bytes') });
  const r = await redoPush(
    t.redo,
    { postId: ID, prepared: t.prepared(), record: undefined },
    t.opts(),
  );
  assert.equal(t.redo.docs.get(r.documentId!)!.data.cover, 'old-cover');
  assert.equal(t.last()!.assets[sha256('cover bytes')], 'old-cover');
});

test('a type without a field reelkit writes stops with its name', async () => {
  const t = setup();
  t.redo.typeFields = async () => REEL_FIELDS.filter((f) => f !== 'sourceLine');
  await assert.rejects(
    redoPush(t.redo, { postId: ID, prepared: t.prepared(), record: undefined }, t.opts()),
    /sourceLine/,
  );
  assert.deepEqual(t.redo.writes(), []);
});
