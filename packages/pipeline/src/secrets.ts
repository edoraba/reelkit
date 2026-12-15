import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { repoRoot } from './paths';

/**
 * API keys come from Envergo (D-046), never from a file: `.envergo` at the repo root names the
 * project and environment, `envergo pull` decrypts the keys for this process only. A key is read
 * the first time a command needs it, so the commands without keys work without Envergo. Keys stay
 * in memory and never reach the processes the pipeline starts (ffmpeg, whisper, the local voices).
 * A key already in the environment wins: `envergo run -- pnpm pipeline ...` works the same way.
 */
export type SecretName =
  | 'GEMINI_API_KEY'
  | 'FREESOUND_API_KEY'
  | 'CONTENT_S3_KEY_ID'
  | 'CONTENT_S3_SECRET_KEY'
  | 'REDO_INGEST_KEY'
  | 'REDO_API_URL';

const ABOUT: Record<SecretName, string> = {
  GEMINI_API_KEY: 'Google AI Studio key, from a Google project without billing',
  FREESOUND_API_KEY: 'free Freesound account, API credentials',
  CONTENT_S3_KEY_ID:
    'keyID of the B2 application key restricted to the content bucket (listFiles, readFiles, writeFiles), D-060',
  CONTENT_S3_SECRET_KEY: 'applicationKey of that same B2 application key, D-060',
  REDO_INGEST_KEY:
    'ingest key of the Redo space refattura-social, made in Redo: Settings, API keys, "Ingest"',
  REDO_API_URL: 'base URL of the Redo API, https://redo.redergo.net/api',
};

const TIMEOUT_MS = 60_000;

let pulled: Map<string, string> | undefined;

/** The value of a key, from the environment or from Envergo. Throws with what to do when missing. */
export function secret(name: SecretName): string {
  const fromEnv = process.env[name];
  if (fromEnv) return fromEnv;
  pulled ??= pull();
  const value = pulled.get(name);
  if (value) return value;
  const { project, env } = target();
  const about = (ABOUT as Partial<Record<string, string>>)[name];
  throw new Error(
    `${name} is not in Envergo (project ${project}, env ${env}). Add it from your own terminal: ` +
      `envergo set --project ${project} --env ${env} ${name}=<value>${about ? ` (${about})` : ''}.`,
  );
}

function target(): { project: string; env: string } {
  const file = path.join(repoRoot, '.envergo');
  if (!existsSync(file)) {
    throw new Error(
      'No .envergo at the repo root: it names the Envergo project of the keys ({ "project": "reelkit", "env": "dev" }).',
    );
  }
  const { project, env } = JSON.parse(readFileSync(file, 'utf8')) as {
    project?: string;
    env?: string;
  };
  if (!project || !env) throw new Error('.envergo needs both "project" and "env"');
  return { project, env };
}

function pull(): Map<string, string> {
  const { project, env } = target();
  const r = spawnSync('envergo', ['pull', '--project', project, '--env', env], {
    cwd: repoRoot,
    encoding: 'utf8',
    // No stdin: envergo must not start its interactive login or password prompt behind this
    // process, where nobody would see it. It fails instead, and the error says what to run.
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: TIMEOUT_MS,
    windowsHide: true,
  });
  const code = (r.error as NodeJS.ErrnoException | undefined)?.code;
  if (code === 'ENOENT') {
    throw new Error(
      'Envergo CLI not found: reelkit reads its API keys from Envergo (D-046). Install it, then ' +
        'run envergo login and envergo unlock in your own terminal (CLAUDE.md, Setting up another PC).',
    );
  }
  if (code === 'ETIMEDOUT') {
    throw new Error(
      `Envergo did not answer within ${TIMEOUT_MS / 1000} s. Check envergo whoami in your own terminal and retry.`,
    );
  }
  if (r.error) throw new Error(`Envergo could not start: ${r.error.message}`);
  if (r.status !== 0) {
    const said = (r.stderr ?? '')
      .replace(/^Password:\s*/m, '')
      .replace(/^Error:\s*/m, '')
      .trim();
    throw new Error(
      `Envergo could not read the API keys (project ${project}, env ${env}): ${said}\n${advice(said)}`,
    );
  }
  const keys = new Map<string, string>();
  for (const line of r.stdout.split(/\r?\n/)) {
    const m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line);
    if (m) keys.set(m[1]!, m[2]!);
  }
  return keys;
}

/** What to run for the usual failures; both commands are interactive, so never from here. */
function advice(said: string): string {
  if (/not logged in|session expired/i.test(said)) {
    return 'The Envergo session is missing or expired: run envergo login in your own terminal, then retry.';
  }
  if (/decryption|authentication failed|password/i.test(said)) {
    return 'Envergo is locked: run envergo unlock in your own terminal (it asks your password and keeps it 7 days), then retry.';
  }
  return 'Run envergo whoami in your own terminal: envergo login if the session expired, envergo unlock if it asks the password.';
}
