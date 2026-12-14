import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { gridFindings, type CutoutPaletteKey, type GridPost } from '@reelkit/brand';
import { contentDir, rel, repoRoot } from './paths';
import { loadCarousel } from './post/carousel';
import { loadPost, loadPostJson, postPaths } from './post/post';
import { bin } from './tools/registry';

/**
 * Profile grid preview (spec docs/superpowers/specs/2026-11-27-reel-covers-design.md): the posts
 * by date, newest first as Instagram shows them, each as the centered 3:4 tile of its cover (a
 * reel's out/cover.jpg, a carousel's first Instagram slide), three across, with the grid rules
 * of guidelines/strategy.md. Warnings only: the calendar is Edoardo's.
 */

const TILE = { w: 360, h: 480, gap: 4 } as const;
const COLUMNS = 3;

interface Tile extends GridPost {
  image: string | null;
  format: 'reel' | 'carousel';
}

function tilesOf(from: string | undefined, count: number): Tile[] {
  const dir = path.join(contentDir, 'posts');
  const posts = readdirSync(dir)
    .filter((id) => existsSync(path.join(dir, id, 'post.json')))
    .map((id) => loadPostJson(id))
    // LinkedIn has no profile grid: its posts are not tiles (LinkedIn post spec). An ad is never
    // in <content>/posts (loadPostJson stops it), nor a tile (D-059).
    .filter((p) => p.format !== 'linkedin' && p.format !== 'ad')
    .filter((p) => !from || p.date >= from)
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
    .slice(0, count);
  return posts
    .map((post): Tile => {
      const p = postPaths(post.id);
      if (post.format === 'carousel') {
        const image = path.join(p.igDir, '01.jpg');
        return {
          id: post.id,
          format: 'carousel',
          palette: loadCarousel(post.id).carousel.slides[0]!.palette,
          image: existsSync(image) ? image : null,
        };
      }
      return {
        id: post.id,
        format: 'reel',
        palette: loadPost(post.id).script.beats[0]!.palette as CutoutPaletteKey,
        image: existsSync(p.cover) ? p.cover : null,
      };
    })
    .reverse();
}

/** The mark at the top right of a tile: one square for a reel, two offset for a carousel. */
const mark = (format: Tile['format']) =>
  format === 'reel'
    ? 'drawbox=x=318:y=16:w=26:h=26:color=white@0.95:t=fill'
    : 'drawbox=x=312:y=22:w=24:h=24:color=white@0.95:t=4,drawbox=x=320:y=14:w=24:h=24:color=white@0.95:t=4';

/** Renders packages/pipeline/out/grid/grid.png and returns it with every grid finding. */
export function renderGrid(opts: { from?: string; count?: number } = {}): {
  file: string;
  findings: string[];
} {
  const tiles = tilesOf(opts.from, opts.count ?? 12);
  if (tiles.length === 0) throw new Error('No posts to show in the grid');
  const findings = [
    ...tiles.filter((t) => !t.image).map((t) => `${t.id}: no cover image`),
    ...gridFindings(tiles),
  ];
  const args = ['-v', 'error', '-y'];
  for (const t of tiles) {
    if (t.image) args.push('-i', t.image);
    else args.push('-f', 'lavfi', '-i', `color=c=gray:s=${TILE.w}x${TILE.h}`);
  }
  const scaled = tiles
    .map(
      (t, i) =>
        `[${i}]crop='min(iw,ih*3/4)':'min(ih,iw*4/3)',scale=${TILE.w}:${TILE.h},setsar=1,${mark(t.format)}[t${i}]`,
    )
    .join(';');
  const layout = tiles
    .map(
      (_, i) =>
        `${(i % COLUMNS) * (TILE.w + TILE.gap)}_${Math.floor(i / COLUMNS) * (TILE.h + TILE.gap)}`,
    )
    .join('|');
  const labels = tiles.map((_, i) => `[t${i}]`).join('');
  const stack =
    tiles.length === 1
      ? `${labels}null`
      : `${labels}xstack=inputs=${tiles.length}:layout=${layout}:fill=white`;
  const outDir = path.join(repoRoot, 'packages', 'pipeline', 'out', 'grid');
  mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, 'grid.png');
  args.push('-filter_complex', `${scaled};${stack}`, '-frames:v', '1', file);
  const res = spawnSync(bin.ffmpeg, args, { encoding: 'utf8' });
  if (res.status !== 0) throw new Error(`ffmpeg could not compose the grid: ${res.stderr}`);
  console.log(`-> ${rel(file)} (${tiles.length} posts, newest first)`);
  return { file, findings };
}
