/**
 * Creates the application key of the content bucket (D-060) and writes it to Envergo, without
 * printing it. Run by Edoardo in his own terminal, with the master key of Redergo's EU B2 account
 * in B2_APPLICATION_KEY_ID and B2_APPLICATION_KEY (read with Read-Host, never typed into a
 * command line that is kept in the history):
 *
 *   pnpm exec tsx scripts/content-key.ts
 *
 * The key is bound to the bucket of reelkit.config.json (or `--bucket <name>`) with listBuckets,
 * listFiles, readFiles and writeFiles: never deleteFiles. It is created with the native API v3,
 * as Redo's own keys are (redergo-hub deploy/b2/crea-chiavi.mjs): a bucket-bound key created by
 * the b2 CLI 5.x uses v4 and is refused by clients that speak older versions.
 * A key with the same name is left alone: delete it on the B2 site first to make a new one.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { config, repoRoot } from '../packages/pipeline/src/paths';

const KEY_NAME = 'reelkit-content';
const CAPABILITIES = ['listBuckets', 'listFiles', 'readFiles', 'writeFiles'];

const argBucket = process.argv.includes('--bucket')
  ? process.argv[process.argv.indexOf('--bucket') + 1]
  : undefined;
const storage = config.content.storage;
const bucket = argBucket ?? (storage.kind === 's3' ? storage.bucket : undefined);
if (!bucket) {
  console.error('No bucket: set content.storage in reelkit.config.json or pass --bucket <name>.');
  process.exit(1);
}

const id = process.env.B2_APPLICATION_KEY_ID?.trim();
const key = process.env.B2_APPLICATION_KEY?.trim();
if (!id || !key) {
  console.error(
    'B2_APPLICATION_KEY_ID and B2_APPLICATION_KEY are missing: the master key of the EU account, read with Read-Host.',
  );
  process.exit(1);
}

interface Auth {
  token: string;
  accountId: string;
  apiUrl: string;
}

const authRes = await fetch('https://api.backblazeb2.com/b2api/v3/b2_authorize_account', {
  headers: { Authorization: 'Basic ' + Buffer.from(`${id}:${key}`).toString('base64') },
});
if (!authRes.ok) {
  console.error(`B2 refused the login (HTTP ${authRes.status}): check the master key.`);
  process.exit(1);
}
const a = (await authRes.json()) as {
  authorizationToken: string;
  accountId: string;
  apiInfo: { storageApi: { apiUrl: string } };
};
const auth: Auth = {
  token: a.authorizationToken,
  accountId: a.accountId,
  apiUrl: a.apiInfo.storageApi.apiUrl,
};
if (!auth.apiUrl.includes('api003')) {
  console.error(`This is not the EU account (${auth.apiUrl}). Stopping.`);
  process.exit(1);
}

async function call<T>(op: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${auth.apiUrl}/b2api/v3/${op}`, {
    method: 'POST',
    headers: { Authorization: auth.token },
    body: JSON.stringify({ accountId: auth.accountId, ...body }),
  });
  const json = (await res.json()) as T & { code?: string; message?: string };
  if (!res.ok) throw new Error(`${op}: HTTP ${res.status} ${json.code}: ${json.message}`);
  return json;
}

const { buckets } = await call<{ buckets: Array<{ bucketId: string; bucketType: string }> }>(
  'b2_list_buckets',
  { bucketName: bucket },
);
const found = buckets[0];
if (!found) {
  console.error(`No bucket ${bucket} in this account.`);
  process.exit(1);
}
if (found.bucketType !== 'allPrivate') {
  console.error(`${bucket} is ${found.bucketType}, not allPrivate. Stopping.`);
  process.exit(1);
}

const existing: Array<{ keyName: string }> = [];
for (let start: string | null = null; ;) {
  const r: { keys: Array<{ keyName: string }>; nextApplicationKeyId: string | null } = await call(
    'b2_list_keys',
    { maxKeyCount: 1000, ...(start && { startApplicationKeyId: start }) },
  );
  existing.push(...r.keys);
  if (!r.nextApplicationKeyId) break;
  start = r.nextApplicationKeyId;
}
if (existing.some((k) => k.keyName === KEY_NAME)) {
  console.log(
    `${KEY_NAME} exists already: left as it is. Delete it on the B2 site first to make a new one.`,
  );
  process.exit(0);
}

const created = await call<{ applicationKeyId: string; applicationKey: string }>('b2_create_key', {
  keyName: KEY_NAME,
  capabilities: CAPABILITIES,
  bucketId: found.bucketId,
});
console.log(`${KEY_NAME}: created on ${bucket} with ${CAPABILITIES.join(', ')}.`);

const { project, env } = JSON.parse(readFileSync(path.join(repoRoot, '.envergo'), 'utf8')) as {
  project: string;
  env: string;
};
const pairs = [
  `CONTENT_S3_KEY_ID=${created.applicationKeyId}`,
  `CONTENT_S3_SECRET_KEY=${created.applicationKey}`,
];
// Envergo's CLI takes values only as KEY=VALUE arguments, so they sit on this process's command
// line while `envergo set` runs (the limit Redo's script notes too): run it on a personal PC.
console.log(`\nWriting them to Envergo (${project}/${env}). If it asks for its password, type it.`);
const r = spawnSync('envergo', ['set', '--project', project, '--env', env, ...pairs], {
  stdio: 'inherit',
  shell: false,
});
if (r.status === 0) {
  console.log('\nDone: 2 values written to Envergo, none printed.');
} else {
  console.log(`\nenvergo set failed. Paste these into Envergo (${project}/${env}) by hand:`);
  for (const p of pairs) console.log(`  ${p.replace('=', '  ->  ')}`);
}
