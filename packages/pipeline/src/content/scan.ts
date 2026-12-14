import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { FileMap, PostRef } from './revision';

/** Auto-review frames and half-written outputs never belong to a revision. */
const SKIPPED_DIRS = new Set(['review']);
const TEMPORARY = /\.tmp\./;

/** Every file of a post folder with its SHA-256 and size, keyed by a `/` path; empty if missing. */
export async function scanPost(dir: string): Promise<FileMap> {
  const files: FileMap = {};
  const walk = (abs: string, rel: string) => {
    for (const e of readdirSync(abs, { withFileTypes: true })) {
      const key = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) {
        if (!SKIPPED_DIRS.has(e.name)) walk(path.join(abs, e.name), key);
      } else if (e.isFile() && !TEMPORARY.test(e.name)) {
        const bytes = readFileSync(path.join(abs, e.name));
        files[key] = {
          sha256: createHash('sha256').update(bytes).digest('hex'),
          size: bytes.length,
        };
      }
    }
  };
  if (existsSync(dir)) walk(dir, '');
  return Object.fromEntries(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

/** The post and ad folders of the content folder that hold a `post.json`, sorted. */
export function localPosts(contentDir: string): PostRef[] {
  const posts: PostRef[] = [];
  for (const kind of ['ads', 'posts'] as const) {
    const dir = path.join(contentDir, kind);
    if (!existsSync(dir)) continue;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory() && existsSync(path.join(dir, e.name, 'post.json')))
        posts.push(`${kind}/${e.name}`);
    }
  }
  return posts.sort();
}
