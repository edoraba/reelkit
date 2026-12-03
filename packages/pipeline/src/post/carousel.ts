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
import { writeSlidesPdf } from './pdf';
import { loadPostJson, postPaths, setStatus } from './post';

/**
 * Carousel posts (D-048): carousel.json rendered by the `Carousel-ig` (1080x1350) and
 * `Carousel-tiktok` (1080x1920) compositions into numbered JPEG slides, with a fingerprint per
 * format in out/render.json.
 */
export const CAROUSEL_FORMATS: readonly CarouselFormat[] = ['ig', 'tiktok'];

/** Largest slide each platform takes (Instagram publishing API, TikTok photo posts). */
const MAX_BYTES: Record<CarouselFormat, number> = { ig: 8 * 1024 ** 2, tiktok: 20 * 1024 ** 2 };

/**
 * out/render.json of a carousel: the fingerprint of carousel.json at each format's render, and
 * at the LinkedIn document's (made from the Instagram slides).
 */
interface CarouselRenderRecord {
  formats: Partial<Record<CarouselFormat, string>>;
  linkedin?: string;
}

/** What a carousel post produces: the slides of each format and the LinkedIn document. */
export type CarouselOutput = CarouselFormat | 'linkedin';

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
  const post = loadPostJson(id);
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
  return { formats: raw.formats ?? {}, ...(raw.linkedin ? { linkedin: raw.linkedin } : {}) };
}

/** True when a format's slides are all there and were rendered from this carousel.json. */
function freshFormat(id: string, format: CarouselFormat): boolean {
  const { carousel, inputs: now } = loadCarousel(id);
  const dir = dirOf(id, format);
  const slides = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.jpg')) : [];
  return slides.length === carousel.slides.length && readRecord(id).formats[format] === now;
}

/**
 * The first output that is missing or was made from another carousel.json (the Instagram
 * slides, the TikTok slides, then the LinkedIn document), else null. `pipeline ready` refuses a
 * post with a stale output.
 */
export function staleCarouselRender(id: string): CarouselOutput | null {
  for (const format of CAROUSEL_FORMATS) if (!freshFormat(id, format)) return format;
  const { inputs: now } = loadCarousel(id);
  if (!existsSync(postPaths(id).linkedinPdf) || readRecord(id).linkedin !== now) return 'linkedin';
  return null;
}

/** Writes the LinkedIn document from fresh Instagram slides and records it. */
async function linkedinFromSlides(id: string): Promise<void> {
  if (!freshFormat(id, 'ig')) {
    throw new Error(
      `the Instagram slides of ${id} are missing or older than carousel.json: render them first (\`pipeline carousel ${id} --only ig\`)`,
    );
  }
  const { inputs, post } = loadCarousel(id);
  const p = postPaths(id);
  await writeSlidesPdf({ dir: p.igDir, out: p.linkedinPdf, title: post.title, date: post.date });
  const record = readRecord(id);
  record.linkedin = inputs;
  writeFileSync(postPaths(id).renderRecord, JSON.stringify(record, null, 2) + '\n');
}

/**
 * Renders the slides of a carousel post into out/ig/01.jpg... and out/tiktok/01.jpg..., then the
 * LinkedIn document out/linkedin.pdf from the Instagram slides; `only` makes one output
 * (`linkedin` packs the existing Instagram slides, without Remotion, and leaves the status). A
 * scaled render is a check: it goes to packages/pipeline/out/render/<id>/ and records nothing.
 * After a full render the post is `rendered` once every output is fresh.
 */
export async function renderCarouselPost(
  id: string,
  opts: { only?: CarouselOutput; scale?: number } = {},
): Promise<void> {
  // Packing slides that did not change is not a new render: the status stays, as with
  // `pipeline cover` writing the published reel (the PDF is not in git, so every clone repacks it).
  if (opts.only === 'linkedin') {
    if (opts.scale) throw new Error('--only linkedin makes no slides: drop --scale');
    await linkedinFromSlides(id);
    return;
  }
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
  if (!opts.scale && formats.includes('ig')) await linkedinFromSlides(id);
  if (!opts.scale && staleCarouselRender(id) === null) setStatus(id, 'rendered');
}
