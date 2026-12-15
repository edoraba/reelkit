import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import type { Post } from '@reelkit/schema';
import { RedoError, type RedoApi, type RedoAsset, type RedoDocument } from './client';
import type { FieldValue, MediaSlot, PostForRedo } from './fields';
import { canonicalJson, fieldHash, sha256 } from './hash';

/**
 * The push of one post to Redo (publishing spec, "`pipeline redo-push <id>`"): creates the draft,
 * or updates it field by field, and never overwrites a person. A field is reelkit's to write only
 * when Redo still holds what reelkit last wrote (its recorded hash), or when reelkit never wrote it
 * and it is empty in Redo; a field that already holds reelkit's value is adopted. Anything else is
 * a person's edit: a conflict, and then nothing at all is written unless `force`. A scheduled or
 * published document gets no upload and no write.
 */

export type RedoRecord = NonNullable<Post['redo']>;

export interface PushOptions {
  dryRun: boolean;
  force: boolean;
  now: () => Date;
  /** Called with the record after each write and upload, so a stopped push resumes. */
  save: (record: RedoRecord) => void;
  log: (line: string) => void;
}

export interface PushResult {
  outcome: 'created' | 'updated' | 'unchanged' | 'conflict' | 'locked';
  documentId: string | null;
  /** Fields written (or, in a dry run, that would be). */
  written: string[];
  /** Files uploaded (or, in a dry run, that would be). */
  uploaded: number;
  /** Fields a person changed in Redo. */
  conflicts: string[];
  /** On a locked document: the fields whose value in Redo is not reelkit's. */
  differs: string[];
  /** The document's status in Redo. */
  status: string | null;
}

/** Statuses whose document refuses the ingest key's writes. */
const LOCKED = new Set(['scheduled', 'published', 'published_changed']);
const CONTENT_TYPES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.pdf': 'application/pdf',
};
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const READY_POLL_MS = 2_000;
const READY_TIMEOUT_MS = 120_000;

interface LocalFile {
  file: string;
  sha: string;
  size: number;
  contentType: string;
}

interface Media {
  slot: MediaSlot;
  files: LocalFile[];
}

/**
 * `insync`: Redo already holds reelkit's value. `ours`: Redo still holds what reelkit last wrote.
 * `empty`: reelkit never wrote it and Redo has nothing. `unknown`: a media field reelkit never
 * wrote whose files are not uploaded yet (Redo answers the asset it has for the same bytes, so the
 * upload tells). `conflict`: a person's value.
 */
type State = 'insync' | 'ours' | 'empty' | 'unknown' | 'conflict';

const json = (value: unknown): FieldValue => ({ format: 'json', value });
const sentOf = (v: FieldValue) => sha256(canonicalJson(v));
const isEmpty = (v: unknown) =>
  v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0);
const mediaValue = (m: Media, ids: string[]): unknown => (m.slot.many ? ids : (ids[0] ?? null));
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Every media file, read and checked before anything is written (Review Focus 5). */
function readMedia(slots: MediaSlot[]): Media[] {
  return slots.map((slot) => {
    if (slot.files.length === 0) throw new Error(`${slot.field}: no media files to send`);
    const files = slot.files.map((file) => {
      if (!existsSync(file)) throw new Error(`${slot.field}: missing media file ${file}`);
      const contentType = CONTENT_TYPES[path.extname(file).toLowerCase()];
      if (!contentType) throw new Error(`${slot.field}: unknown media type of ${file}`);
      const size = statSync(file).size;
      const max = contentType.startsWith('video/') ? MAX_VIDEO_BYTES : MAX_FILE_BYTES;
      if (size > max) {
        throw new Error(`${slot.field}: ${file} is ${size} bytes, Redo takes at most ${max}`);
      }
      return { file, sha: sha256(readFileSync(file)), size, contentType };
    });
    return { slot, files };
  });
}

const show = (v: unknown): string => {
  const s = typeof v === 'string' ? JSON.stringify(v) : canonicalJson(v ?? null);
  return s.length > 400 ? `${s.slice(0, 400)}...` : s;
};

/** Redo's value of a field for the log: a rich text is Portable Text there, not worth printing. */
const showRedo = (v: FieldValue | null, value: unknown) =>
  v?.format === 'markdown' && !isEmpty(value) ? '(rich text, see Redo)' : show(value);

function classify(field: string, v: FieldValue | null, doc: RedoDocument, rec: RedoRecord): State {
  const redoHash = doc.hashes[field] ?? fieldHash(null);
  const r = rec.fields[field];
  const value = doc.data[field];
  if (v === null) {
    // A media field whose files are not all uploaded yet: its value is not known.
    if (r && r.hash === redoHash) return 'ours';
    if (isEmpty(value)) return r ? 'conflict' : 'empty';
    return r ? 'conflict' : 'unknown';
  }
  if (v.format === 'markdown') {
    // Redo saves a rich text as Portable Text: its hash cannot be computed from the markdown, so
    // only the record (or emptiness) tells whose value it is.
    if (r && r.hash === redoHash) return r.sent === sentOf(v) ? 'insync' : 'ours';
    if (isEmpty(value) && v.value === '') return 'insync';
    if (!r && isEmpty(value)) return 'empty';
    return 'conflict';
  }
  if (redoHash === fieldHash(v.value)) return 'insync';
  if (r && r.hash === redoHash) return 'ours';
  if (!r && isEmpty(value)) return 'empty';
  return 'conflict';
}

/** On a locked document: whether Redo's value is not reelkit's (a rich text only when it can tell). */
function differs(field: string, v: FieldValue, doc: RedoDocument, rec: RedoRecord): boolean {
  const redoHash = doc.hashes[field] ?? fieldHash(null);
  if (v.format === 'json') return redoHash !== fieldHash(v.value);
  const r = rec.fields[field];
  if (r && r.hash === redoHash) return r.sent !== sentOf(v);
  if (r && r.sent === sentOf(v)) return true;
  return isEmpty(doc.data[field]) !== (v.value === '');
}

async function findDocument(
  api: RedoApi,
  postId: string,
  type: string,
  record: RedoRecord | undefined,
): Promise<RedoDocument | null> {
  if (record?.documentId) {
    let doc: RedoDocument;
    try {
      doc = await api.getDocument(record.documentId);
    } catch (err) {
      if (err instanceof RedoError && err.status === 404) {
        throw new Error(
          `${postId}: document ${record.documentId} is no longer in Redo. If it was deleted on ` +
            'purpose, remove "redo" from post.json and push again to create a new draft.',
        );
      }
      throw err;
    }
    if (doc.data.reelkitId !== postId) {
      throw new Error(
        `${postId}: document ${doc.id} in Redo is the post ${show(doc.data.reelkitId)}, not this one: check "redo" in post.json`,
      );
    }
    return doc;
  }
  for (const d of await api.listDocuments(type)) {
    const doc = await api.getDocument(d.id);
    if (doc.data.reelkitId === postId) return doc;
  }
  return null;
}

class Push {
  readonly result: PushResult = {
    outcome: 'unchanged',
    documentId: null,
    written: [],
    uploaded: 0,
    conflicts: [],
    differs: [],
    status: null,
  };
  rec: RedoRecord | undefined;
  private assets: Record<string, string>;

  constructor(
    private readonly api: RedoApi,
    private readonly postId: string,
    private readonly prepared: PostForRedo,
    private readonly media: Media[],
    record: RedoRecord | undefined,
    private readonly opts: PushOptions,
  ) {
    this.rec = record ? structuredClone(record) : undefined;
    this.assets = { ...(record?.assets ?? {}) };
  }

  private log(line: string) {
    this.opts.log(`${this.postId}: ${line}`);
  }

  private save() {
    if (!this.rec || this.opts.dryRun) return;
    this.rec.assets = { ...this.assets };
    this.opts.save(structuredClone(this.rec));
  }

  private touched() {
    if (this.rec) this.rec.pushedAt = this.opts.now().toISOString();
  }

  /** Waits until Redo has processed an asset (video and PDF pass an antivirus first). */
  private async ready(asset: RedoAsset, name: string): Promise<RedoAsset> {
    const start = Date.now();
    let a: RedoAsset | null = asset;
    for (;;) {
      if (!a) throw new Error(`${name}: Redo has no asset ${asset.id} anymore`);
      if (a.status === 'ready') return a;
      if (a.status === 'failed') {
        throw new Error(
          `${name}: Redo could not process it: ${a.failureReason ?? 'no reason given'}`,
        );
      }
      if (Date.now() - start > READY_TIMEOUT_MS) {
        throw new Error(
          `${name}: still ${a.status} in Redo after ${READY_TIMEOUT_MS / 1000} s; push again later (the upload is kept)`,
        );
      }
      await sleep(READY_POLL_MS);
      a = await this.api.getAsset(asset.id);
    }
  }

  /** The asset ids of a media field: reused while ready in Redo, else uploaded, one at a time. */
  private async upload(m: Media): Promise<string[]> {
    const ids: string[] = [];
    for (const f of m.files) {
      const name = `${m.slot.field} ${path.basename(f.file)}`;
      const known = this.assets[f.sha];
      if (known) {
        const a = await this.api.getAsset(known);
        if (a && a.status !== 'failed') {
          ids.push((await this.ready(a, name)).id);
          continue;
        }
      }
      const filename = `${this.postId}-${m.slot.field}-${path.basename(f.file)}`;
      const { assetId, uploadUrl } = await this.api.presign(filename, f.contentType, f.size);
      await this.api.upload(uploadUrl, readFileSync(f.file), f.contentType);
      // Redo may answer an older asset with the same bytes: that one is the id to keep.
      const done = await this.api.complete(assetId);
      this.assets[f.sha] = done.id;
      this.result.uploaded++;
      this.touched();
      this.save();
      ids.push((await this.ready(done, name)).id);
    }
    return ids;
  }

  private knownIds(m: Media): string[] | null {
    const ids = m.files.map((f) => this.assets[f.sha]);
    return ids.every((id): id is string => id !== undefined) ? ids : null;
  }

  async create(): Promise<PushResult> {
    const { type, fields, createOnly } = this.prepared;
    const plain = Object.entries(fields).filter(([, v]) => v.format === 'json');
    if (this.opts.dryRun) {
      const files = this.media.reduce((n, m) => n + m.files.length, 0);
      this.result.outcome = 'created';
      this.result.written = [...Object.keys(fields), ...this.media.map((m) => m.slot.field)];
      this.result.uploaded = files;
      this.log(
        `would create a ${type} draft in Redo, upload ${files} file(s) and write ${this.result.written.join(', ')}`,
      );
      return this.result;
    }
    const data: Record<string, unknown> = {};
    for (const [f, v] of plain) data[f] = v.value;
    const ids: Record<string, string[]> = {};
    for (const m of this.media) {
      ids[m.slot.field] = await this.upload(m);
      data[m.slot.field] = mediaValue(m, ids[m.slot.field]!);
    }
    for (const [f, v] of Object.entries(createOnly)) data[f] = v.value;
    const doc = await this.api.createDocument(type, data);
    this.rec = { documentId: doc.id, fields: {}, assets: {} };
    this.touched();
    for (const [f, v] of plain) {
      this.rec.fields[f] = { hash: doc.hashes[f] ?? fieldHash(v.value), sent: sentOf(v) };
    }
    for (const m of this.media) {
      const v = json(mediaValue(m, ids[m.slot.field]!));
      this.rec.fields[m.slot.field] = {
        hash: doc.hashes[m.slot.field] ?? fieldHash(v.value),
        sent: sentOf(v),
      };
    }
    this.save();
    this.log(`created the ${type} draft ${doc.id} in Redo`);
    this.result.written.push(...plain.map(([f]) => f), ...this.media.map((m) => m.slot.field));
    // The rich texts go in markdown, through the same field writes as an update.
    await this.update(doc);
    this.result.outcome = this.result.conflicts.length > 0 ? 'conflict' : 'created';
    return this.result;
  }

  async update(doc: RedoDocument): Promise<PushResult> {
    const r = this.result;
    r.documentId = doc.id;
    r.status = doc.status;
    const before = this.rec ? canonicalJson(this.rec) : null;
    const rec: RedoRecord = (this.rec ??= { documentId: doc.id, fields: {}, assets: {} });
    const { fields } = this.prepared;
    const states = new Map<string, State>();
    const intended = new Map<string, FieldValue | null>();
    for (const [f, v] of Object.entries(fields)) intended.set(f, v);
    for (const m of this.media) {
      const ids = this.knownIds(m);
      intended.set(m.slot.field, ids ? json(mediaValue(m, ids)) : null);
    }
    for (const [f, v] of intended) states.set(f, classify(f, v, doc, rec));

    const adopt = (f: string, v: FieldValue) => {
      const hash = doc.hashes[f] ?? fieldHash(null);
      const sent = sentOf(v);
      const old = rec.fields[f];
      if (old?.hash !== hash || old.sent !== sent) rec.fields[f] = { hash, sent };
    };
    for (const [f, s] of states) {
      const v = intended.get(f);
      if (s === 'insync' && v) adopt(f, v);
    }
    const saveIfChanged = () => {
      rec.assets = { ...this.assets };
      if (canonicalJson(rec) !== before) this.save();
    };

    if (LOCKED.has(doc.status)) {
      r.outcome = 'locked';
      r.differs = Object.entries(fields)
        .filter(([f, v]) => differs(f, v, doc, rec))
        .map(([f]) => f);
      const what =
        doc.status === 'scheduled'
          ? 'to change it, a person unschedules it in Redo (or sends it back with Request changes), then push again'
          : 'it is online: to change it, a person withdraws it in Redo, then push again';
      this.log(`${doc.status} in Redo (document ${doc.id}): no upload and no write; ${what}`);
      for (const f of r.differs) {
        this.log(
          `  ${f} differs: Redo ${showRedo(fields[f]!, doc.data[f])}, reelkit ${show(fields[f]!.value)}`,
        );
      }
      // Media: compared when reelkit knows the asset ids of its files, or when Redo still holds
      // what reelkit uploaded before and the files changed since; else they cannot be told apart.
      const unknown: string[] = [];
      for (const m of this.media) {
        const f = m.slot.field;
        const redoHash = doc.hashes[f] ?? fieldHash(null);
        const ids = this.knownIds(m);
        const differ = ids
          ? redoHash !== fieldHash(mediaValue(m, ids))
          : rec.fields[f]?.hash === redoHash
            ? true
            : null;
        if (differ === null) unknown.push(f);
        else if (differ) {
          r.differs.push(f);
          this.log(`  ${f} differs: Redo holds other media than the post's files`);
        }
      }
      if (unknown.length > 0) {
        this.log(`  not compared (media reelkit never uploaded): ${unknown.join(', ')}`);
      }
      if (r.differs.length === 0) this.log('  everything compared matches reelkit');
      saveIfChanged();
      return r;
    }

    if (doc.review?.open) {
      this.log(`open request for changes in Redo: ${doc.review.note ?? '(no note)'}`);
    }

    const conflict = (f: string) => {
      const v = intended.get(f) ?? null;
      r.conflicts.push(f);
      this.log(
        `  ${f} changed in Redo: Redo ${showRedo(v, doc.data[f])}, reelkit ${v ? show(v.value) : '(new media files)'}`,
      );
    };
    const conflicts = [...states].filter(([, s]) => s === 'conflict').map(([f]) => f);
    if (conflicts.length > 0 && !this.opts.force) {
      this.log(
        'a person changed these fields in Redo: nothing was written. Carry the edits into post.json and push again, or --force to overwrite them',
      );
      conflicts.forEach(conflict);
      r.outcome = 'conflict';
      saveIfChanged();
      return r;
    }

    const toWrite = (f: string) => {
      const s = states.get(f);
      return (
        s === 'ours' || s === 'empty' || s === 'unknown' || (s === 'conflict' && this.opts.force)
      );
    };

    if (this.opts.dryRun) {
      let files = 0;
      for (const m of this.media) {
        if (!toWrite(m.slot.field)) continue;
        for (const f of m.files) {
          const known = this.assets[f.sha];
          const a = known ? await this.api.getAsset(known) : null;
          if (!a || a.status === 'failed') files++;
        }
      }
      r.written = [...intended.keys()].filter(toWrite);
      r.uploaded = files;
      r.outcome = r.written.length > 0 || files > 0 ? 'updated' : 'unchanged';
      this.log(
        r.written.length > 0
          ? `would upload ${files} file(s) and write ${r.written.join(', ')} in document ${doc.id}`
          : `nothing to write in document ${doc.id}`,
      );
      return r;
    }

    const values = new Map<string, FieldValue>();
    for (const [f, v] of Object.entries(fields)) values.set(f, v);
    for (const m of this.media) {
      const f = m.slot.field;
      if (!toWrite(f)) continue;
      const v = json(mediaValue(m, await this.upload(m)));
      values.set(f, v);
      if (states.get(f) === 'unknown') {
        if ((doc.hashes[f] ?? fieldHash(null)) === fieldHash(v.value)) {
          states.set(f, 'insync');
          adopt(f, v);
        } else if (!this.opts.force) {
          states.set(f, 'conflict');
        }
      }
    }
    const late = [...states].filter(([, s]) => s === 'conflict').map(([f]) => f);
    if (late.length > 0 && !this.opts.force) {
      this.log(
        'a person changed these media in Redo: nothing was written (the uploads are kept). Check them in Redo, or --force to overwrite them',
      );
      late.forEach(conflict);
      r.outcome = 'conflict';
      saveIfChanged();
      return r;
    }

    for (const f of intended.keys()) {
      if (!toWrite(f)) continue;
      const v = values.get(f)!;
      const ifHash =
        states.get(f) === 'ours' ? rec.fields[f]!.hash : (doc.hashes[f] ?? fieldHash(null));
      let hash: string;
      try {
        ({ hash } = await this.api.writeField(doc.id, f, v, ifHash));
      } catch (err) {
        if (err instanceof RedoError && err.code === 'field_changed') {
          const now = (err.details as { value?: unknown } | undefined)?.value;
          r.conflicts.push(f);
          r.outcome = 'conflict';
          this.log(
            `  ${f} changed in Redo while pushing: Redo ${showRedo(v, now)}, reelkit ${show(v.value)}; nothing more was written`,
          );
          saveIfChanged();
          return r;
        }
        throw err;
      }
      rec.fields[f] = { hash, sent: sentOf(v) };
      this.touched();
      this.save();
      if (!r.written.includes(f)) r.written.push(f);
    }

    const wrote = r.written.length > 0 && r.outcome !== 'created';
    if (doc.review?.open) {
      if (wrote) {
        await this.api.changesMade(doc.id);
        this.log('request for changes closed: the post is back in review');
      } else {
        this.log('nothing written: the request for changes stays open');
      }
    }
    if (r.outcome !== 'created') {
      r.outcome = r.written.length > 0 || r.uploaded > 0 ? 'updated' : 'unchanged';
    }
    saveIfChanged();
    return r;
  }
}

export async function redoPush(
  api: RedoApi,
  input: { postId: string; prepared: PostForRedo; record: RedoRecord | undefined },
  opts: PushOptions,
): Promise<PushResult> {
  const { postId, prepared, record } = input;
  const have = new Set(await api.typeFields(prepared.type));
  const need = [
    ...Object.keys(prepared.fields),
    ...prepared.media.map((m) => m.field),
    ...Object.keys(prepared.createOnly),
  ];
  const missing = need.filter((f) => !have.has(f));
  if (missing.length > 0) {
    throw new Error(
      `${postId}: Redo's type ${prepared.type} has no field ${missing.join(', ')}; the type in Redo and the publishing spec disagree`,
    );
  }
  const media = readMedia(prepared.media);
  const push = new Push(api, postId, prepared, media, record, opts);
  const doc = await findDocument(api, postId, prepared.type, record);
  return doc ? push.update(doc) : push.create();
}
