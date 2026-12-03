import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { feedCrop } from '@reelkit/brand';
import { rel } from '../paths';
import { bin } from '../tools/registry';
import { postPaths } from './post';

/**
 * The copy of an ad for Meta's feeds (spec docs/superpowers/specs/2026-12-03-meta-ad-video-design.md):
 * out/reel.mp4 cut to its centered 4:5 (`feedCrop`), same frames, same audio. The reel itself is
 * never changed. Not in git: `render` makes it again from the reel.
 */

/** Fingerprint of the feed copy: the reel and where it is cut. */
export function feedInputsOf(id: string): string {
  const { width, height, top } = feedCrop;
  return createHash('sha256')
    .update(readFileSync(postPaths(id).reel))
    .update(`${width}x${height}+${top}`)
    .digest('hex')
    .slice(0, 16);
}

/**
 * Writes out/feed-4x5.mp4 through a temporary file and records its fingerprint in
 * out/render.json (`feed`), next to the render's inputs. Throws with ffmpeg's error.
 */
export function writeFeedVideo(id: string): void {
  const p = postPaths(id);
  if (!existsSync(p.reel)) throw new Error(`Missing ${rel(p.reel)}`);
  const tmp = path.join(path.dirname(p.feed), 'feed-4x5.tmp.mp4');
  rmSync(tmp, { force: true });
  const { width, height, top } = feedCrop;
  // Same encoding as the reel (remotion.config.ts, D-034): BT.709, limited range. The audio is
  // copied, so it stays bit-identical.
  const args = [
    '-v',
    'error',
    '-y',
    '-i',
    p.reel,
    '-vf',
    `crop=${width}:${height}:0:${top}`,
    '-c:v',
    'libx264',
    '-crf',
    '18',
    '-preset',
    'medium',
    '-pix_fmt',
    'yuv420p',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-color_range',
    'tv',
    '-c:a',
    'copy',
    '-movflags',
    '+faststart',
    tmp,
  ];
  const res = spawnSync(bin.ffmpeg, args, { encoding: 'utf8', windowsHide: true });
  if (res.status !== 0 || !existsSync(tmp)) {
    rmSync(tmp, { force: true });
    throw new Error(`ffmpeg could not write the feed copy: ${res.stderr || res.error?.message}`);
  }
  renameSync(tmp, p.feed);
  const record = existsSync(p.renderRecord)
    ? (JSON.parse(readFileSync(p.renderRecord, 'utf8')) as Record<string, unknown>)
    : {};
  writeFileSync(
    p.renderRecord,
    JSON.stringify({ ...record, feed: feedInputsOf(id) }, null, 2) + '\n',
  );
}

/** True when the feed copy is missing or was cut from another reel.mp4 (or another crop). */
export function staleFeed(id: string): boolean {
  const p = postPaths(id);
  if (!existsSync(p.feed) || !existsSync(p.reel) || !existsSync(p.renderRecord)) return true;
  const recorded = (JSON.parse(readFileSync(p.renderRecord, 'utf8')) as { feed?: string }).feed;
  return recorded !== feedInputsOf(id);
}
