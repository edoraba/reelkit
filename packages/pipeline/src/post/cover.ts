import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { cardExitFrames, cardSettleFrames, COVER_FRAMES, counterThumpFrames } from '@reelkit/brand';
import {
  MascotPlan,
  type PostCover,
  type ReelTimeline,
  type Scene,
  type Script,
} from '@reelkit/schema';
import { writeJson } from '../json';
import { rel, repoRoot } from '../paths';
import { loadPost, loadPostJson, postPaths, timelineOf } from './post';
import { publishInputsOf, writePublishVideo } from './publish';
import { cardLeaveFrame, FPS, headlineTimes, toFrame } from './timing';

/**
 * Reel covers (spec docs/superpowers/specs/2026-11-27-reel-covers-design.md): the `cover` block
 * of post.json and the reel's own scene card drawn by the `Cover` still into out/cover.jpg, then
 * the published copy out/publish.mp4 with the cover on its first frame (publishing spec), both
 * recorded with their fingerprint in out/cover.json.
 */

/** Largest cover the Instagram API takes (`cover_url`). */
const MAX_BYTES = 8 * 1024 ** 2;

/** out/cover.json: what the cover was made from, the TikTok cover frame, the published copy. */
export interface CoverRecord {
  inputs: string;
  /**
   * `video_cover_timestamp_ms` of the TikTok Content Posting API. Unused since the published
   * copy carries the cover on its first frame (publishing spec); kept for a paid plan or an API.
   */
  tiktokCoverMs: number;
  /** Fingerprint of out/publish.mp4 (`publishInputsOf`), once written. */
  publish?: string;
}

/**
 * The card of the cover: the scene of `cover.beat`, or of the first beat. Only the reel's own
 * scenes, never the product scene.
 */
export function coverCard(
  script: Script,
  cover: PostCover,
): { beat: string; scene: Scene } | { error: string } {
  const beat = cover.beat ? script.beats.find((b) => b.id === cover.beat) : script.beats[0];
  if (!beat) return { error: `cover.beat "${cover.beat}" is not a beat of script.json` };
  if (!beat.scene) {
    return {
      error: cover.beat
        ? `beat ${beat.id} has no scene to be the cover card`
        : 'the first beat has no scene: name a beat with a scene in cover.beat',
    };
  }
  if (beat.scene.kind === 'app') {
    return { error: `beat ${beat.id} shows the product scene, which is never a cover card` };
  }
  return { beat: beat.id, scene: beat.scene };
}

/** Frames of a counter's roll, as the reel rolls it (SceneLayer.tsx). */
function rollFramesOf(t: ReelTimeline, beat: string): number {
  const b = t.beats.find((x) => x.id === beat);
  if (!b?.scene) return 45;
  return Math.max(12, Math.min(45, toFrame(b.endMs) - toFrame(b.scene.atMs) - 4));
}

/**
 * The TikTok cover frame: late in the hook, 400 ms before its headline leaves, when the label
 * on the highlighted word, the card and the motifs have all settled (the first moment of a
 * complete hook still had the label growing); not before every hook word is on screen and the
 * card has settled (plus 200 ms). Never once the headline leaves (2 frames before) or the card
 * starts leaving (1 frame before its fade): a hook too short for its card to settle (a counter
 * rolls to the end of its beat) gets the card fully drawn, still rolling, never fading.
 */
export function tiktokCoverMs(t: ReelTimeline, plan?: MascotPlan): number {
  const hook = headlineTimes(t, plan)[0]!;
  const first = t.beats[0]!;
  let ready = hook.completeMs;
  let lastFrame = toFrame(hook.endMs) - 2;
  const s = first.scene;
  if (s && s.kind !== 'app') {
    const settle =
      s.kind === 'counter'
        ? 4 + rollFramesOf(t, first.id) + counterThumpFrames
        : s.kind === 'choice' && s.pick
          ? cardSettleFrames['choice-pick']!
          : (cardSettleFrames[s.kind] ?? 8);
    ready = Math.max(ready, ((toFrame(s.atMs) + settle) * 1000) / FPS);
    const leave = cardLeaveFrame(t, plan, first.id);
    if (leave !== undefined) lastFrame = Math.min(lastFrame, leave - cardExitFrames - 1);
  }
  const late = Math.max(ready + 200, hook.endMs - 400);
  return Math.round(Math.min(late, (lastFrame * 1000) / FPS));
}

const fileBytes = (file: string) => (existsSync(file) ? readFileSync(file) : Buffer.alloc(0));

/** Fingerprint of what the cover is made from: the cover block, script, words and mascot plan. */
export function coverInputsOf(id: string): string {
  const p = postPaths(id);
  const cover = JSON.stringify(loadPostJson(id).cover ?? null);
  const h = createHash('sha256').update(cover);
  for (const file of [p.script, p.words, p.mascot]) h.update(fileBytes(file));
  return h.digest('hex').slice(0, 16);
}

function readCoverRecord(id: string): Partial<CoverRecord> {
  const file = postPaths(id).coverRecord;
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Partial<CoverRecord>) : {};
}

/**
 * "cover.jpg" when the cover is missing or was made from other inputs; "publish.mp4" when the
 * cover is fresh and the published copy is missing or was made from another reel, cover or
 * COVER_FRAMES; else null.
 */
export function staleCover(id: string): 'cover.jpg' | 'publish.mp4' | null {
  const p = postPaths(id);
  if (!existsSync(p.cover) || !existsSync(p.coverRecord)) return 'cover.jpg';
  const record = readCoverRecord(id);
  if (record.inputs !== coverInputsOf(id)) return 'cover.jpg';
  if (!existsSync(p.publish) || !existsSync(p.reel)) return 'publish.mp4';
  return record.publish === publishInputsOf(id) ? null : 'publish.mp4';
}

/**
 * Makes the cover of a reel and its published copy: renders out/cover.jpg when it is missing or
 * stale (an unchanged cover is not drawn again; `force` draws it anyway, after a change to the
 * Cover composition, the brand or the fonts, which the fingerprint does not see), then writes
 * out/publish.mp4 when it is missing or stale, and records both in out/cover.json. A scaled
 * render is a check: it goes to packages/pipeline/out/render/<id>-cover.jpg and records
 * nothing. The status never changes.
 */
export function renderCover(id: string, opts: { scale?: number; force?: boolean } = {}): void {
  if (opts.scale) {
    renderCoverStill(id, opts);
    return;
  }
  if (opts.force || staleCover(id) === 'cover.jpg') renderCoverStill(id, {});
  else console.log(`${rel(postPaths(id).cover)} is up to date`);
  if (!opts.force && staleCover(id) === null) {
    console.log(`${rel(postPaths(id).publish)} is up to date`);
    return;
  }
  // The fingerprint of the files as read, before ffmpeg: an edit meanwhile leaves it stale.
  const publish = publishInputsOf(id);
  writePublishVideo(id);
  const p = postPaths(id);
  writeJson(p.coverRecord, { ...readCoverRecord(id), publish });
  console.log(`-> ${rel(p.publish)} (cover on the first ${COVER_FRAMES} frame(s))`);
}

/** Renders out/cover.jpg and records it, or a scaled check render that records nothing. */
function renderCoverStill(id: string, opts: { scale?: number }): void {
  const post = loadPostJson(id);
  if (post.format === 'carousel')
    throw new Error(`${id} is a carousel: its first slide is its cover`);
  if (!post.cover) {
    throw new Error(`${id} has no cover block in post.json (guidelines/generation.md, "Cover")`);
  }
  if (!post.cover.title.includes(post.cover.highlight)) {
    throw new Error(`the highlight "${post.cover.highlight}" is not in the cover title`);
  }
  const { script } = loadPost(id);
  const card = coverCard(script, post.cover);
  if ('error' in card) throw new Error(card.error);
  const p = postPaths(id);
  // The fingerprint of the files as loaded, before the render: an edit meanwhile leaves it stale.
  const inputs = coverInputsOf(id);
  const plan = existsSync(p.mascot)
    ? MascotPlan.parse(JSON.parse(readFileSync(p.mascot, 'utf8')))
    : undefined;
  const timeline = timelineOf(id, '', plan);
  const props = {
    postId: id,
    palette: script.beats[0]!.palette,
    cover: post.cover,
    scene: card.scene,
    rollFrames: rollFramesOf(timeline, card.beat),
    year: Number(post.date.slice(0, 4)),
  };
  const scratch = path.join(repoRoot, 'packages', 'pipeline', 'out', 'render');
  mkdirSync(scratch, { recursive: true });
  const propsFile = path.join(scratch, `${id}-cover.json`);
  writeJson(propsFile, props);
  const tmp = path.join(scratch, `${id}-cover.tmp.jpg`);
  rmSync(tmp, { force: true });
  const args = [
    'exec',
    'remotion',
    'still',
    'Cover',
    tmp,
    `--props=${propsFile}`,
    '--image-format=jpeg',
    '--jpeg-quality=92',
  ];
  if (opts.scale) args.push(`--scale=${opts.scale}`);
  const res = spawnSync('pnpm', args, {
    cwd: path.join(repoRoot, 'packages', 'video'),
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (res.status !== 0 || !existsSync(tmp)) throw new Error('Remotion render of the cover failed');
  if (opts.scale) {
    const out = path.join(scratch, `${id}-cover.jpg`);
    renameSync(tmp, out);
    console.log(`-> ${rel(out)} (check only, nothing recorded)`);
    return;
  }
  const bytes = statSync(tmp).size;
  if (bytes > MAX_BYTES) {
    throw new Error(
      `the cover is ${(bytes / 1024 ** 2).toFixed(1)} MB, over the 8 MB of Instagram`,
    );
  }
  mkdirSync(path.dirname(p.cover), { recursive: true });
  renameSync(tmp, p.cover);
  // A new cover makes the published copy stale: its fingerprint is dropped with the old record.
  const record: CoverRecord = { inputs, tiktokCoverMs: tiktokCoverMs(timeline, plan) };
  writeJson(p.coverRecord, record);
  console.log(`-> ${rel(p.cover)}`);
}
