import type { FieldValue } from './fields';

/**
 * Redo Content's API as the ingest key of the space `refattura-social` reaches it (publishing
 * spec, "`pipeline redo-push <id>`"; Redo's `modules/content.md`, "La chiave ingest"): the types
 * and documents of the space, field writes with `ifHash`, media uploads and `changes-made`. The key
 * cannot publish, schedule, withdraw or delete, and this client has no call for any of them.
 */
export const REDO_SPACE = 'refattura-social';

/** An error answered by Redo: `{ error: { code, message, details? } }`. */
export class RedoError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'RedoError';
  }
}

export interface RedoDocument {
  id: string;
  type: string;
  status: string;
  data: Record<string, unknown>;
  hashes: Record<string, string>;
  review?: { open: boolean; note: string | null };
}

export interface RedoAsset {
  id: string;
  status: string;
  failureReason?: string | null;
}

export interface RedoApi {
  /** The `apiName` of every field of a type. */
  typeFields(type: string): Promise<string[]>;
  listDocuments(type: string): Promise<Array<{ id: string; status: string }>>;
  getDocument(id: string): Promise<RedoDocument>;
  createDocument(type: string, data: Record<string, unknown>): Promise<RedoDocument>;
  /** Writes one field; `hash` is Redo's hash of the value just saved (`written.hash`). */
  writeField(
    id: string,
    field: string,
    v: FieldValue,
    ifHash?: string,
  ): Promise<{ doc: RedoDocument; hash: string }>;
  presign(
    filename: string,
    contentType: string,
    size: number,
  ): Promise<{ assetId: string; uploadUrl: string }>;
  upload(url: string, bytes: Buffer, contentType: string): Promise<void>;
  /** Confirms an upload: the asset, or the one already in the space with the same bytes. */
  complete(assetId: string): Promise<RedoAsset>;
  /** The asset, or `null` when Redo has it no more. */
  getAsset(id: string): Promise<RedoAsset | null>;
  /** Closes an open request for changes: the post is back in review. */
  changesMade(id: string): Promise<void>;
}

/** Waits after a 429, which Redo answers without `Retry-After` past 120 requests a minute. */
const RATE_WAITS_MS = [15_000, 30_000, 60_000];
const CALL_TIMEOUT_MS = 60_000;
const UPLOAD_TIMEOUT_MS = 10 * 60_000;

function errorOf(status: number, body: unknown, what: string): RedoError {
  const error = (body as { error?: { code?: unknown; message?: unknown; details?: unknown } })
    ?.error;
  const code = typeof error?.code === 'string' ? error.code : undefined;
  const said = typeof error?.message === 'string' ? error.message : `HTTP ${status}`;
  if (status === 401) {
    return new RedoError(
      'Redo refused the ingest key (401): it is wrong, revoked or expired. Make a new one in Redo ' +
        '(Settings, API keys, "Ingest", space refattura-social), then from your own terminal: ' +
        'envergo set --project reelkit --env dev REDO_INGEST_KEY=<key>.',
      status,
      code,
    );
  }
  return new RedoError(`Redo ${what}: ${said} (${status})`, status, code, error?.details);
}

export function createRedoClient(opts: {
  url: string;
  key: string;
  sleep?: (ms: number) => Promise<void>;
}): RedoApi {
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const base = `${opts.url.replace(/\/+$/, '')}/content/spaces/${REDO_SPACE}`;

  async function call<T>(method: string, route: string, body?: unknown): Promise<T> {
    const what = `${method} ${route.split('?')[0]}`;
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(base + route, {
        method,
        headers: {
          Authorization: `Bearer ${opts.key}`,
          Accept: 'application/json',
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
      });
      const text = await res.text();
      let parsed: unknown;
      try {
        parsed = text ? JSON.parse(text) : undefined;
      } catch {
        parsed = undefined;
      }
      if (res.status === 429) {
        const wait = RATE_WAITS_MS[attempt];
        if (wait !== undefined) {
          await sleep(wait);
          continue;
        }
        throw new RedoError(
          `Redo ${what}: still over the key's limit of requests after ${RATE_WAITS_MS.length} waits; retry in a few minutes (429)`,
          429,
          'rate_limited',
        );
      }
      if (!res.ok) throw errorOf(res.status, parsed, what);
      return parsed as T;
    }
  }

  const id = (s: string) => encodeURIComponent(s);

  return {
    async typeFields(type) {
      const t = await call<{ fields: Array<{ apiName: string }> }>('GET', `/types/${id(type)}`);
      return t.fields.map((f) => f.apiName);
    },
    async listDocuments(type) {
      const all: Array<{ id: string; status: string }> = [];
      let cursor: string | null = null;
      do {
        const q = new URLSearchParams({ type });
        if (cursor) q.set('cursor', cursor);
        const page: {
          items: Array<{ id: string; status: string }>;
          nextCursor: string | null;
        } = await call('GET', `/documents?${q.toString()}`);
        all.push(...page.items.map((d) => ({ id: d.id, status: d.status })));
        cursor = page.nextCursor;
      } while (cursor);
      return all;
    },
    getDocument: (doc) => call<RedoDocument>('GET', `/documents/${id(doc)}`),
    createDocument: (type, data) =>
      call<RedoDocument>('POST', '/documents', { type, locale: 'it', data }),
    async writeField(doc, field, v, ifHash) {
      const res = await call<RedoDocument & { written: { field: string; hash: string } }>(
        'PUT',
        `/documents/${id(doc)}/fields/${id(field)}`,
        { format: v.format, value: v.value, ...(ifHash ? { ifHash } : {}) },
      );
      return { doc: res, hash: res.written.hash };
    },
    presign: (filename, contentType, size) =>
      call<{ assetId: string; uploadUrl: string }>('POST', '/assets/presign', {
        filename,
        contentType,
        size,
      }),
    async upload(url, bytes, contentType) {
      const res = await fetch(url, {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body: new Uint8Array(bytes),
        signal: AbortSignal.timeout(UPLOAD_TIMEOUT_MS),
      });
      if (!res.ok) {
        throw new RedoError(`Redo upload: the storage answered ${res.status}`, res.status);
      }
    },
    complete: (asset) => call<RedoAsset>('POST', `/assets/${id(asset)}/complete`),
    async getAsset(asset) {
      try {
        return await call<RedoAsset>('GET', `/assets/${id(asset)}`);
      } catch (err) {
        if (err instanceof RedoError && err.status === 404) return null;
        throw err;
      }
    },
    async changesMade(doc) {
      await call<unknown>('POST', `/documents/${id(doc)}/changes-made`);
    },
  };
}
