import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { FileEntry } from './revision';

/**
 * `.sync.json` at the root of the content folder, local only: per post, the revision the folder
 * is based on and its files at that revision. A missing or damaged record reads as empty, so the
 * next pull is a first pull and adopts what matches instead of trusting a guess.
 */
const SyncRecordSchema = z.strictObject({
  version: z.literal(1),
  posts: z.record(
    z.string(),
    z.strictObject({ base: z.string(), files: z.record(z.string(), FileEntry) }),
  ),
});
export type SyncRecord = z.infer<typeof SyncRecordSchema>;

const FILE = '.sync.json';

export function readRecord(contentDir: string): SyncRecord {
  try {
    return SyncRecordSchema.parse(JSON.parse(readFileSync(path.join(contentDir, FILE), 'utf8')));
  } catch {
    return { version: 1, posts: {} };
  }
}

/** Written to a temporary file and renamed, so an interrupted write never leaves half a record. */
export function writeRecord(contentDir: string, record: SyncRecord): void {
  mkdirSync(contentDir, { recursive: true });
  const file = path.join(contentDir, FILE);
  writeFileSync(`${file}.tmp`, JSON.stringify(record, null, 2) + '\n');
  renameSync(`${file}.tmp`, file);
}
