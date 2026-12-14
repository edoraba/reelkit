/**
 * Prettier on the hand-written and pipeline-written JSON of the content folder (D-060), with the
 * repo's own settings: the folder now lives outside the repo, where Prettier would not find them.
 * words.json and mouth.json stay as the pipeline writes them (they are fingerprinted as bytes).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { contentDir, repoRoot } from '../packages/pipeline/src/paths';

const SKIPPED = new Set(['words.json', 'mouth.json', '.sync.json']);

function jsonFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) return jsonFiles(abs);
    return e.isFile() && e.name.endsWith('.json') && !SKIPPED.has(e.name) ? [abs] : [];
  });
}

if (!existsSync(contentDir)) {
  console.error(`no content folder at ${contentDir}`);
  process.exit(1);
}
const files = jsonFiles(contentDir);
const prettier = path.join(repoRoot, 'node_modules', 'prettier', 'bin', 'prettier.cjs');
// In batches: a Windows command line stops at 32767 characters.
let status = 0;
for (let i = 0; i < files.length; i += 40) {
  const r = spawnSync(
    process.execPath,
    [
      prettier,
      '--config',
      path.join(repoRoot, '.prettierrc.json'),
      '--ignore-path',
      path.join(repoRoot, '.prettierignore'),
      '--log-level',
      'warn',
      '--write',
      ...files.slice(i, i + 40),
    ],
    { stdio: 'inherit', cwd: repoRoot },
  );
  if (r.status !== 0) status = r.status ?? 1;
}
console.log(`${files.length} JSON files of ${contentDir} formatted`);
process.exit(status);
