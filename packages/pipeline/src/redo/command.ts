import { pushToBucket } from '../content/command';
import { writeJson } from '../json';
import { loadLinkedIn } from '../post/linkedin';
import { loadPostJson, postPaths, setStatus } from '../post/post';
import { findingLine, printFindings, readyGate } from '../post/ready';
import { secret } from '../secrets';
import { createRedoClient } from './client';
import { publishedFields, redoFieldsOf } from './fields';
import { redoPush, type RedoRecord } from './push';

/**
 * `pipeline redo-push <id>` (publishing spec, milestone 2 of D-055): hands a ready post to Redo
 * as a draft through the ingest key of `refattura-social`, or updates its draft, then records
 * `post.redo`, sets the status `sent` and pushes the post to the content bucket. Never publishes,
 * schedules, unschedules or withdraws: those are a person's decisions in Redo. Returns the exit
 * code: 1 on a conflict, on a scheduled document that differs from the post, and on errors.
 */
export async function runRedoPush(
  id: string,
  opts: { dryRun: boolean; force: boolean },
): Promise<number> {
  const post = loadPostJson(id);
  if (post.format === 'ad') {
    console.log(
      `${id}: an ad never goes to Redo (D-059): hand out/reel.mp4 and out/feed-4x5.mp4 to the ads team`,
    );
    return 1;
  }
  if (post.status !== 'ready-for-review' && post.status !== 'sent') {
    console.log(`${id} is ${post.status}: run \`pipeline ready ${id}\` first`);
    return 1;
  }
  const { findings, problems } = await readyGate(id);
  const errors = findings.filter((f) => f.level === 'error');
  if (errors.length > 0 || problems.length > 0) {
    printFindings(errors);
    for (const line of problems) console.log(line);
    console.log(
      `not pushed: ${id} is not ready (out/check.json), fix it and run \`pipeline ready ${id}\``,
    );
    return 1;
  }
  const warnings = findings.filter((f) => f.level === 'warning').map(findingLine);
  const linkedin = post.format === 'linkedin' ? loadLinkedIn(id).linkedin : null;
  const prepared = redoFieldsOf({
    post,
    linkedin,
    dirOf: (pid) => postPaths(pid).dir,
    warnings,
  });
  const api = createRedoClient({ url: secret('REDO_API_URL'), key: secret('REDO_INGEST_KEY') });
  const save = (record: RedoRecord) => {
    writeJson(postPaths(id).post, { ...loadPostJson(id), redo: record });
  };
  const r = await redoPush(
    api,
    { postId: id, prepared, record: post.redo },
    { dryRun: opts.dryRun, force: opts.force, now: () => new Date(), save, log: console.log },
  );
  const doc = r.documentId ? `document ${r.documentId}` : 'a new document';
  const summary: Record<typeof r.outcome, string> = {
    created: `created ${doc}`,
    updated: `updated ${doc}: ${r.written.length} field(s) written, ${r.uploaded} file(s) uploaded`,
    unchanged: `${doc} already matches the post`,
    conflict: `not pushed: ${r.conflicts.join(', ')} changed in Redo`,
    locked: `${doc} is ${r.status ?? 'locked'} in Redo: nothing written`,
  };
  console.log(`${id}: ${opts.dryRun ? '(dry run) ' : ''}${summary[r.outcome]}`);
  if (opts.dryRun) return r.outcome === 'conflict' ? 1 : 0;

  // What would go out on a locked document differs from the post: this version is not in Redo.
  const published = publishedFields(prepared);
  const goesOut = r.outcome === 'locked' ? r.differs.filter((f) => published.includes(f)) : [];
  // Otherwise the post is in Redo whenever its document exists and holds no conflict.
  if (r.outcome !== 'conflict' && goesOut.length === 0 && loadPostJson(id).status !== 'sent') {
    setStatus(id, 'sent');
    console.log(`${id} -> sent`);
  }
  const pushed = await pushToBucket(id, `redo-push: ${r.outcome}`);
  if (r.outcome === 'conflict') return 1;
  // A scheduled post that would go out with another text or other media than the post's: a
  // person decides in Redo. Internal fields (sources, review notes, the suggested date) do not go out.
  if (r.status === 'scheduled' && goesOut.length > 0) {
    console.log(`${id}: scheduled with ${goesOut.join(', ')} different from post.json`);
    return 1;
  }
  return pushed ? 0 : 1;
}
