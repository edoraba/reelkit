import {
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import type { StorageConfig } from '@reelkit/schema';
import type { ContentStore } from './store';

type S3Storage = Extract<StorageConfig, { kind: 's3' }>;

/** What to do when the bucket refuses: the usual causes, said plainly. */
function explain(err: unknown, what: string): Error {
  const e = err as { name?: string; $metadata?: { httpStatusCode?: number }; message?: string };
  const status = e.$metadata?.httpStatusCode;
  if (e.name === 'AccessDenied' || status === 403 || status === 401)
    return new Error(
      `${what}: the bucket refused the key (${e.name ?? status}). Check that CONTENT_S3_KEY_ID and ` +
        'CONTENT_S3_SECRET_KEY in Envergo are the application key of this bucket, with listFiles, ' +
        'readFiles and writeFiles.',
    );
  return new Error(`${what}: ${e.name ?? 'error'} ${e.message ?? String(err)}`);
}

/**
 * The content's bucket over the S3-compatible API (Backblaze B2, D-060). Path-style requests, the
 * keys under the configured prefix, checksums only when a call requires them (S3-compatible
 * services do not all accept the SDK's default checksum headers; checked on the real bucket by the
 * migration's probe). Only list, head, get and put: nothing is ever deleted from here.
 */
export function createS3Store(
  storage: S3Storage,
  keys: { keyId: string; secretKey: string },
): ContentStore {
  const client = new S3Client({
    endpoint: storage.endpoint,
    region: storage.region,
    forcePathStyle: true,
    credentials: { accessKeyId: keys.keyId, secretAccessKey: keys.secretKey },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });
  const prefix = storage.prefix.replace(/^\/+|\/+$/g, '');
  const full = (key: string) => (prefix ? `${prefix}/${key}` : key);
  const strip = (key: string) => (prefix ? key.slice(prefix.length + 1) : key);
  const Bucket = storage.bucket;

  return {
    async list(sub) {
      const keys: string[] = [];
      let ContinuationToken: string | undefined;
      try {
        do {
          const page = await client.send(
            new ListObjectsV2Command({ Bucket, Prefix: full(sub), ContinuationToken }),
          );
          for (const o of page.Contents ?? []) if (o.Key) keys.push(strip(o.Key));
          ContinuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
        } while (ContinuationToken);
      } catch (err) {
        throw explain(err, `listing ${sub}`);
      }
      return keys.sort();
    },
    async has(key) {
      try {
        await client.send(new HeadObjectCommand({ Bucket, Key: full(key) }));
        return true;
      } catch (err) {
        const e = err as { name?: string; $metadata?: { httpStatusCode?: number } };
        if (e.name === 'NotFound' || e.$metadata?.httpStatusCode === 404) return false;
        throw explain(err, `checking ${key}`);
      }
    },
    async get(key) {
      try {
        const res = await client.send(new GetObjectCommand({ Bucket, Key: full(key) }));
        if (!res.Body) throw new Error('empty body');
        return Buffer.from(await res.Body.transformToByteArray());
      } catch (err) {
        throw explain(err, `reading ${key}`);
      }
    },
    async put(key, body) {
      try {
        await client.send(
          new PutObjectCommand({
            Bucket,
            Key: full(key),
            Body: body,
            ContentLength: body.length,
            ContentType: key.endsWith('.json') ? 'application/json' : 'application/octet-stream',
          }),
        );
      } catch (err) {
        throw explain(err, `writing ${key}`);
      }
    },
  };
}
