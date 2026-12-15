import { createHash } from 'node:crypto';

/**
 * Redo's canonical JSON (`common/canonical-json.ts` of redergo-hub): keys sorted at every level,
 * no spaces, `undefined` keys dropped. Kept byte for byte the same, because Redo's field hashes are
 * computed on it and reelkit compares its own values with them.
 */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, inner]) => inner !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([key, inner]) => `${JSON.stringify(key)}:${canonicalJson(inner)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/** SHA-256 in hex. */
export function sha256(bytes: Buffer | string): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/**
 * Redo's hash of a field (`documents/field-hash.ts`): SHA-256 of the canonical JSON of the saved
 * value; a missing field is `null`.
 */
export function fieldHash(value: unknown): string {
  return sha256(canonicalJson(value ?? null));
}
