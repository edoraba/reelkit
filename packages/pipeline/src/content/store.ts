/**
 * Where the content's blobs and revisions are kept (D-060): a private S3-compatible bucket, or a
 * folder in the tests. Keys are relative to the configured prefix and always use `/`. Nothing is
 * ever overwritten or deleted through this interface: a blob's name is its hash and a revision's
 * name is unique, so `put` only ever writes a key that does not exist yet.
 */
export interface ContentStore {
  /** Every key under `prefix`, all pages, sorted. */
  list(prefix: string): Promise<string[]>;
  has(key: string): Promise<boolean>;
  get(key: string): Promise<Buffer>;
  put(key: string, body: Buffer): Promise<void>;
}
