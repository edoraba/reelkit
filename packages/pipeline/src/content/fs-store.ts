import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { ContentStore } from './store';

/**
 * A folder used as a bucket, for the tests of the sync engine. `put` on an existing key throws:
 * the engine must never overwrite, and here that is checked instead of assumed.
 */
export function createFsStore(root: string): ContentStore {
  const file = (key: string) => path.join(root, ...key.split('/'));
  const walk = (dir: string, prefix: string): string[] =>
    existsSync(dir)
      ? readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
          e.isDirectory()
            ? walk(path.join(dir, e.name), `${prefix}${e.name}/`)
            : [`${prefix}${e.name}`],
        )
      : [];
  return {
    async list(prefix) {
      return walk(root, '')
        .filter((k) => k.startsWith(prefix))
        .sort();
    },
    async has(key) {
      return existsSync(file(key));
    },
    async get(key) {
      return readFileSync(file(key));
    },
    async put(key, body) {
      if (existsSync(file(key))) throw new Error(`fs store: ${key} exists, nothing is overwritten`);
      mkdirSync(path.dirname(file(key)), { recursive: true });
      writeFileSync(file(key), body);
    },
  };
}
