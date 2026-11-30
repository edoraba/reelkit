import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, rmSync } from 'node:fs';
import path from 'node:path';
import { COVER_FRAMES } from '@reelkit/brand';
import { rel } from '../paths';
import { bin } from '../tools/registry';
import { postPaths } from './post';

/**
 * The published copy of a reel (spec docs/superpowers/specs/2026-11-30-publishing-design.md):
 * out/reel.mp4 with its first COVER_FRAMES frames replaced by out/cover.jpg, so the platforms,
 * which take the first frame, show the cover. Same frames, same audio; out/reel.mp4 is never
 * changed. Not in git: it goes to Redo.
 */

/** Fingerprint of the published copy: the reel, the cover and how many frames it covers. */
export function publishInputsOf(id: string): string {
  const p = postPaths(id);
  return createHash('sha256')
    .update(readFileSync(p.reel))
    .update(readFileSync(p.cover))
    .update(String(COVER_FRAMES))
    .digest('hex')
    .slice(0, 16);
}

/** Writes out/publish.mp4 through a temporary file. Throws with ffmpeg's error. */
export function writePublishVideo(id: string): void {
  const p = postPaths(id);
  for (const file of [p.reel, p.cover]) {
    if (!existsSync(file)) throw new Error(`Missing ${rel(file)}`);
  }
  const tmp = path.join(path.dirname(p.publish), 'publish.tmp.mp4');
  rmSync(tmp, { force: true });
  // The JPEG is full range, the video limited range: converted, the cover frame keeps the reel's
  // colors instead of flashing brighter. The audio is copied, so it stays bit-identical.
  const filter =
    '[1:v]scale=in_range=full:out_range=limited,format=yuv420p[c];' +
    `[0:v][c]overlay=shortest=1:enable='lt(n\\,${COVER_FRAMES})'[v]`;
  const args = [
    '-v',
    'error',
    '-y',
    '-i',
    p.reel,
    '-loop',
    '1',
    '-i',
    p.cover,
    '-filter_complex',
    filter,
    '-map',
    '[v]',
    '-map',
    '0:a',
    '-c:v',
    'libx264',
    '-crf',
    '18',
    '-preset',
    'medium',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'copy',
    '-movflags',
    '+faststart',
    tmp,
  ];
  const res = spawnSync(bin.ffmpeg, args, { encoding: 'utf8', windowsHide: true });
  if (res.status !== 0 || !existsSync(tmp)) {
    rmSync(tmp, { force: true });
    throw new Error(
      `ffmpeg could not write the published reel: ${res.stderr || res.error?.message}`,
    );
  }
  renameSync(tmp, p.publish);
}
