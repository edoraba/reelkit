import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_CONFIG, parseReelkitConfig, type ReelkitConfig } from '@reelkit/schema';

function findRepoRoot(start: string): string {
  let dir = start;
  for (;;) {
    if (existsSync(path.join(dir, 'pnpm-workspace.yaml'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir)
      throw new Error('Repo root not found: no pnpm-workspace.yaml above ' + start);
    dir = parent;
  }
}

export const repoRoot = findRepoRoot(path.dirname(fileURLToPath(import.meta.url)));
export const toolsDir = path.join(repoRoot, 'tools');
export const downloadsDir = path.join(toolsDir, '.downloads');

/** `reelkit.config.json` (D-060), or the defaults when the repository has none. */
function loadConfig(): ReelkitConfig {
  const file = path.join(repoRoot, 'reelkit.config.json');
  if (!existsSync(file)) return DEFAULT_CONFIG;
  try {
    return parseReelkitConfig(JSON.parse(readFileSync(file, 'utf8')));
  } catch (err) {
    throw new Error(`reelkit.config.json: ${err instanceof Error ? err.message : String(err)}`);
  }
}

export const config = loadConfig();
/** The content folder: posts/ and ads/, outside git (D-060). */
export const contentDir = path.resolve(repoRoot, config.content.dir);

/** Executable file name for the current OS. */
export function exe(name: string): string {
  return process.platform === 'win32' ? `${name}.exe` : name;
}

/** Path relative to the repo root, with forward slashes, for logs. */
export function rel(p: string): string {
  return path.relative(repoRoot, p).split(path.sep).join('/');
}
