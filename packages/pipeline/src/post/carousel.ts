import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import type { CarouselFormat } from '@reelkit/brand';
import { Carousel, Post } from '@reelkit/schema';
import { rel, repoRoot } from '../paths';
import { postPaths, setStatus } from './post';

/**
 * Carousel posts (D-048): carousel.json rendered by the `Carousel-ig` (1080x1350) and
 * `Carousel-tiktok` (1080x1920) compositions into numbered JPEG slides, with a fingerprint per
 * format in out/render.json.
 */
export const CAROUSEL_FORMATS: readonly CarouselFormat[] = ['ig', 'tiktok'];

/** Largest slide each platform takes (Instagram publishing API, TikTok photo posts). */
const MAX_BYTES: Record<CarouselFormat, number> = { ig: 8 * 1024 ** 2, tiktok: 20 * 1024 ** 2 };

/** out/render.json of a carousel: the fingerprint of carousel.json at each format's render. */
interface CarouselRenderRecord {
  formats: Partial<Record<CarouselFormat, string>>;
}

function readJson(file: string): unknown {
  if (!existsSync(file)) throw new Error(`Missing ${rel(file)}`);
  return JSON.parse(readFileSync(file, 'utf8'));
}

/** Fingerprint of what the slides are made from: the bytes of carousel.json. */
const fingerprint = (bytes: Buffer) =>
  createHash('sha256').update(bytes).digest('hex').slice(0, 16);

/**
 * post.json and carousel.json of a carousel post, with the fingerprint of the carousel.json it
 * read (so a render records the file it rendered, not one edited meanwhile); the folder name
 * and both ids must agree.
 */
export function loadCarousel(id: string): { post: Post; carousel: Carousel; inputs: string } {
  const p = postPaths(id);
  const post = Post.parse(readJson(p.post));
  if (!existsSync(p.carousel)) throw new Error(`Missing ${rel(p.carousel)}`);
  const bytes = readFileSync(p.carousel);
  const carousel = Carousel.parse(JSON.parse(bytes.toString('utf8')));
  if (post.id !== id || carousel.postId !== id) {
    throw new Error(
      `Post id mismatch in ${rel(p.dir)}: folder, post.json and carousel.json must agree`,
    );
  }
  if (post.format !== 'carousel') throw new Error(`${id} is a ${post.format}, not a carousel`);
  return { post, carousel, inputs: fingerprint(bytes) };
}

const dirOf = (id: string, format: CarouselFormat) =>
  format === 'ig' ? postPaths(id).igDir : postPaths(id).tiktokDir;

function readRecord(id: string): CarouselRenderRecord {
  const file = postPaths(id).renderRecord;
  if (!existsSync(file)) return { formats: {} };
  const raw = readJson(file) as Partial<CarouselRenderRecord>;
  return { formats: raw.formats ?? {} };
}

/**
 * The first format whose slides are missing or were rendered from another carousel.json, else
 * null. `pipeline ready` refuses a post with a stale format.
 */
export function staleCarouselRender(id: string): CarouselFormat | null {
  const { carousel, inputs: now } = loadCarousel(id);
  const record = readRecord(id);
  for (const format of CAROUSEL_FORMATS) {
    const dir = dirOf(id, format);
    const slides = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.jpg')) : [];
    if (slides.length !== carousel.slides.length || record.formats[format] !== now) return format;
  }
  return null;
}

/**
 * Renders the slides of a carousel post into out/ig/01.jpg... and out/tiktok/01.jpg...; `only`
 * renders one format. A scaled render is a check: it goes to packages/pipeline/out/render/<id>/
 * and records nothing. After a full render the post is `rendered` once both formats are fresh.
 */
export function renderCarouselPost(
  id: string,
  opts: { only?: CarouselFormat; scale?: number } = {},
): void {
  const { carousel, inputs } = loadCarousel(id);
  const formats = opts.only ? [opts.only] : CAROUSEL_FORMATS;
  const scratch = path.join(repoRoot, 'packages', 'pipeline', 'out', 'render');
  const record = readRecord(id);
  for (const format of formats) {
    const props = path.join(scratch, `${id}-${format}.json`);
    mkdirSync(scratch, { recursive: true });
    writeFileSync(props, JSON.stringify({ carousel, format }));
    const frames = path.join(scratch, `${id}-${format}-frames`);
    rmSync(frames, { recursive: true, force: true });
    const args = [
      'exec',
      'remotion',
      'render',
      `Carousel-${format}`,
      frames,
      `--props=${props}`,
      '--sequence',
      '--image-format=jpeg',
      '--jpeg-quality=92',
    ];
    if (opts.scale) args.push(`--scale=${opts.scale}`);
    const res = spawnSync('pnpm', args, {
      cwd: path.join(repoRoot, 'packages', 'video'),
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });
    if (res.status !== 0) throw new Error(`Remotion render of the ${format} slides failed`);
    // Frames come as element-<n>.jpeg (n from 0); slides are 01.jpg, 02.jpg...
    const dir = opts.scale ? path.join(scratch, id, format) : dirOf(id, format);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const rendered = readdirSync(frames).filter((f) => /^element-\d+\.jpe?g$/.test(f));
    if (rendered.length !== carousel.slides.length) {
      throw new Error(`${rendered.length} ${format} frames for ${carousel.slides.length} slides`);
    }
    for (const f of rendered) {
      const n = Number(/(\d+)/.exec(f)![1]) + 1;
      const target = path.join(dir, `${String(n).padStart(2, '0')}.jpg`);
      renameSync(path.join(frames, f), target);
      const bytes = statSync(target).size;
      if (bytes > MAX_BYTES[format]) {
        throw new Error(
          `${rel(target)} is ${(bytes / 1024 ** 2).toFixed(1)} MB, over the ${format} limit`,
        );
      }
    }
    rmSync(frames, { recursive: true, force: true });
    console.log(`-> ${rel(dir)} (${rendered.length} slides)`);
    if (!opts.scale) {
      record.formats[format] = inputs;
      writeFileSync(postPaths(id).renderRecord, JSON.stringify(record, null, 2) + '\n');
    }
  }
  if (!opts.scale && staleCarouselRender(id) === null) setStatus(id, 'rendered');
}
