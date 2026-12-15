import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { checkPost, staleRender, type Finding } from '../check/check';
import { staleCarouselRender } from './carousel';
import { staleCover } from './cover';
import { staleFeed } from './feed';
import { loadPostJson, postPaths } from './post';

/** Runs the self-review of a post and writes its findings to out/check.json (D-038). */
export async function checkAndRecord(id: string): Promise<Finding[]> {
  const findings = await checkPost(id);
  const out = path.join(postPaths(id).dir, 'out', 'check.json');
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify(findings, null, 2) + '\n');
  return findings;
}

/** A finding as one line: its code, its beat and its message. */
export const findingLine = (f: Finding): string =>
  `${f.code}${f.beat ? ` (${f.beat})` : ''}: ${f.message}`;

/** The findings, errors first, as `check` and `ready` print them. */
export function printFindings(findings: Finding[]): void {
  for (const level of ['error', 'warning'] as const) {
    const list = findings.filter((f) => f.level === level);
    console.log(`${list.length} ${level}${list.length === 1 ? '' : 's'}`);
    for (const f of list) console.log(`  ${findingLine(f)}`);
  }
}

/**
 * The gate of `ready` (and of `redo-push`): the check, then every output fresh. `problems` are
 * the lines that say which output is stale and what to run; a post is ready when the findings
 * have no error and there is no problem. reelkit holds no editorial decision (they live in Redo):
 * any post that passes is ready.
 */
export async function readyGate(id: string): Promise<{ findings: Finding[]; problems: string[] }> {
  const findings = await checkAndRecord(id);
  const errors = findings.filter((f) => f.level === 'error').length;
  const problems: string[] = [];
  // With errors the render is not looked at: a post that fails its check (an invalid
  // carousel.json among them) stops at the findings.
  if (errors > 0) return { findings, problems };
  const format = loadPostJson(id).format;
  const carousel = format === 'carousel';
  // A LinkedIn post's stale images and stale reused media are errors of its own check
  // (`render-stale`, `reuse-stale`), so a LinkedIn post without errors is fresh.
  const stale =
    format === 'linkedin'
      ? null
      : carousel
        ? staleCarouselRender(id)
        : (staleRender(id) ??
          // An ad also needs its feed copy cut from this very reel (D-059).
          (format === 'ad' && staleFeed(id) ? 'feed-4x5.mp4' : null));
  // A reel also needs a fresh cover (D-051), looked at once its video is fresh.
  const staleCov = format !== 'reel' || stale ? null : staleCover(id);
  if (staleCov) {
    problems.push(
      `cover: out/${staleCov} is missing or older than its inputs, run \`pipeline cover ${id}\``,
    );
  }
  if (stale === 'linkedin') {
    problems.push(
      `render: out/linkedin.pdf is missing or older than carousel.json, run \`pipeline carousel ${id} --only linkedin\``,
    );
  } else if (stale && carousel) {
    problems.push(
      `render: the ${stale} slides are missing or older than carousel.json, run \`pipeline carousel ${id}\``,
    );
  } else if (stale === 'feed-4x5.mp4') {
    problems.push(
      `render: out/feed-4x5.mp4 is missing or older than out/reel.mp4, run \`pipeline render ${id} --only feed\``,
    );
  } else if (stale) {
    problems.push(
      `render: ${stale === 'reel.mp4' ? 'no out/reel.mp4' : `${stale} changed since out/reel.mp4 was rendered`}, run \`pipeline render ${id}\``,
    );
  }
  return { findings, problems };
}
