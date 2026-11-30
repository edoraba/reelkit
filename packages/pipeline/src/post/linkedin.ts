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
import {
  LinkedInImages,
  LinkedInReuse,
  Post,
  SPLIT_LABELS,
  type LinkedIn,
  type LinkedInSlide,
} from '@reelkit/schema';
import { rel, repoRoot } from '../paths';
import { writeSlidesPdf } from './pdf';
import { postPaths, setStatus } from './post';

/**
 * LinkedIn posts (spec docs/superpowers/specs/2026-11-30-linkedin-post-design.md, D-056):
 * linkedin.json rendered by the `LinkedInPost` composition (1080x1350) into numbered JPEGs in
 * out/linkedin/, packed as out/linkedin.pdf when the post is published `as: "document"`, with
 * the fingerprints in out/render.json. A post that reuses another post's media, or has no
 * linkedin.json (text only), has nothing to render.
 */

/** Largest image LinkedIn takes through Buffer, with room to spare. */
const MAX_BYTES = 5 * 1024 ** 2;

/** out/render.json of a LinkedIn post: what the images and the PDF were made from. */
interface LinkedInRenderRecord {
  slides?: string;
  pdf?: string;
}

const fingerprint = (...parts: Array<string | Buffer>) => {
  const h = createHash('sha256');
  for (const p of parts) h.update(p);
  return h.digest('hex').slice(0, 16);
};

function readJson(file: string): unknown {
  if (!existsSync(file)) throw new Error(`Missing ${rel(file)}`);
  return JSON.parse(readFileSync(file, 'utf8'));
}

/**
 * post.json and linkedin.json of a LinkedIn post, with the fingerprint of the linkedin.json it
 * read; `linkedin` and `inputs` are null for a text-only post. linkedin.json is parsed by its
 * shape (`reuse` or `slides`), so a schema error names the field rather than the union.
 */
export function loadLinkedIn(id: string): {
  post: Post;
  linkedin: LinkedIn | null;
  inputs: string | null;
} {
  const p = postPaths(id);
  const post = Post.parse(readJson(p.post));
  if (post.id !== id) throw new Error(`Post id mismatch in ${rel(p.dir)}: folder and post.json`);
  if (post.format !== 'linkedin') throw new Error(`${id} is a ${post.format}, not a LinkedIn post`);
  if (!existsSync(p.linkedin)) return { post, linkedin: null, inputs: null };
  const bytes = readFileSync(p.linkedin);
  const raw = JSON.parse(bytes.toString('utf8')) as unknown;
  const reuse = typeof raw === 'object' && raw !== null && 'reuse' in raw;
  const linkedin = (reuse ? LinkedInReuse : LinkedInImages).parse(raw);
  if (linkedin.postId !== id) {
    throw new Error(`Post id mismatch in ${rel(p.dir)}: folder and linkedin.json must agree`);
  }
  return { post, linkedin, inputs: fingerprint(bytes) };
}

/** The slides of a creative of its own; none for a reuse or a text-only post. */
export const slidesOf = (l: LinkedIn | null): LinkedInSlide[] =>
  l && 'slides' in l ? l.slides : [];

/** A published text of a slide; `label` for short labels that are not sentences. */
export interface SlideText {
  field: string;
  text: string;
  label: boolean;
}

/** Every text a slide publishes, in reading order, the suppliers' names included. */
export function slideTexts(s: LinkedInSlide): SlideText[] {
  const prose = (field: string, text: string | undefined): SlideText[] =>
    text ? [{ field, text, label: false }] : [];
  const label = (field: string, text: string | undefined): SlideText[] =>
    text ? [{ field, text, label: true }] : [];
  const brands = (field: string, list: Array<{ name: string }> | undefined) =>
    (list ?? []).flatMap((b) => label(field, b.name));
  switch (s.template) {
    case 'numero':
      return [
        ...prose('title', s.title),
        ...label('big', s.big),
        ...label('unit', s.unit),
        ...(s.timeline ?? []).flatMap((p) => [
          ...label('timeline', p.date),
          ...label('timeline', p.label),
        ]),
        ...(s.split
          ? [
              ...label('split', SPLIT_LABELS.base),
              ...label('split', s.split.base),
              ...label('split', SPLIT_LABELS.vat(s.split.rate)),
              ...label('split', s.split.vat),
            ]
          : []),
        ...prose('caption', s.caption),
      ];
    case 'regola':
      return [
        ...prose('title', s.title),
        ...(s.rows ?? []).flatMap((r) => [...label('rows', r.code), ...prose('rows', r.text)]),
        ...prose('body', s.body),
        ...brands('brands', s.brands),
      ];
    case 'caso': {
      const i = s.invoice;
      return [
        ...prose('title', s.title),
        ...label('invoice', i.supplier),
        ...label('invoice', i.branch),
        ...label('invoice', i.amount),
        ...label('invoice', i.vat),
        ...prose('note', s.note),
      ];
    }
    case 'confronto':
      return [
        ...prose('title', s.title),
        ...s.columns.flatMap((c) => [
          ...label('columns', c.label),
          ...brands('columns', c.brands),
          ...(c.items ?? []).flatMap((item) => label('columns', item)),
          ...label('columns', c.verdict),
        ]),
      ];
    case 'prodotto':
      return [...prose('title', s.title), ...prose('body', s.body)];
    case 'checklist':
      switch (s.kind) {
        case 'cover':
          return prose('title', s.title);
        case 'point':
          return [...label('n', s.n), ...prose('title', s.title), ...prose('body', s.body)];
        case 'cta':
          return [...prose('title', s.title), ...prose('body', s.body)];
        case 'card':
          return [...prose('title', s.title), ...s.items.flatMap((item) => label('items', item))];
      }
  }
}

/** What the PDF is made from: the slides, and the title and date in its metadata. */
export const pdfInputsOf = (inputs: string, post: Post): string =>
  fingerprint(inputs, '\n', post.title, '\n', post.date);

function readRecord(id: string): LinkedInRenderRecord {
  const file = postPaths(id).renderRecord;
  return existsSync(file) ? (readJson(file) as LinkedInRenderRecord) : {};
}

function writeRecord(id: string, record: LinkedInRenderRecord): void {
  writeFileSync(postPaths(id).renderRecord, JSON.stringify(record, null, 2) + '\n');
}

const jpgsIn = (dir: string) =>
  existsSync(dir) ? readdirSync(dir).filter((f) => /^\d+\.jpg$/.test(f)) : [];

/**
 * Outputs of a creative of its own left in a post that now reuses another post's media or is
 * text only (a post switched after a render): they must go, or they could be handed over.
 */
function leftoversOf(id: string): string[] {
  const p = postPaths(id);
  return [
    ...(jpgsIn(p.linkedinDir).length > 0 ? [p.linkedinDir] : []),
    ...(existsSync(p.linkedinPdf) ? [p.linkedinPdf] : []),
    ...(existsSync(p.renderRecord) ? [p.renderRecord] : []),
  ];
}

/**
 * The first output that is missing or was made from another linkedin.json: the images, then
 * the PDF of a post published as a document; for a reuse or a text-only post (nothing of their
 * own), `leftover` when the images, PDF or record of an earlier creative are still in out/; null
 * when fresh. `pipeline ready` refuses a post with a stale output.
 */
export function staleLinkedInRender(id: string): 'slides' | 'pdf' | 'leftover' | null {
  const { post, linkedin, inputs } = loadLinkedIn(id);
  if (!linkedin || !inputs || !('slides' in linkedin)) {
    return leftoversOf(id).length > 0 ? 'leftover' : null;
  }
  const record = readRecord(id);
  const p = postPaths(id);
  if (jpgsIn(p.linkedinDir).length !== linkedin.slides.length || record.slides !== inputs) {
    return 'slides';
  }
  if (
    linkedin.as === 'document' &&
    (!existsSync(p.linkedinPdf) || record.pdf !== pdfInputsOf(inputs, post))
  ) {
    return 'pdf';
  }
  return null;
}

/** The `linkedin-overflow` lines the page printed when it cancelled the render. */
function overflowLines(output: string): string[] {
  // Remotion also prints the source line that threw ("slide ${index + 1}"): only real messages.
  const found = output.match(/linkedin-overflow: slide \d+, [^\r\n]*/g) ?? [];
  return [...new Set(found.map((l) => l.trim()))];
}

/**
 * Renders the images of a LinkedIn post into out/linkedin/01.jpg..., then out/linkedin.pdf when
 * it is published as a document (an images post loses any old PDF, so a stale one is never
 * handed over). A scaled render is a check: it goes to packages/pipeline/out/render/<id>/linkedin/
 * and records nothing. After a full render the post is `rendered` once every output is fresh.
 */
export async function renderLinkedInPost(id: string, opts: { scale?: number } = {}): Promise<void> {
  const { post, linkedin, inputs } = loadLinkedIn(id);
  if (!linkedin || !inputs || !('slides' in linkedin)) {
    // An earlier creative's images, PDF and record go, so only the reused media is handed over.
    for (const file of leftoversOf(id)) {
      rmSync(file, { recursive: true, force: true });
      console.log(`removed ${rel(file)}: the post has no creative of its own`);
    }
    console.log(
      linkedin && 'reuse' in linkedin
        ? `${id} publishes the ${linkedin.reuse.media} of ${linkedin.reuse.post}: nothing to render (\`pipeline check\` looks at it)`
        : `${id} is a text-only LinkedIn post: nothing to render`,
    );
    return;
  }
  const p = postPaths(id);
  const scratch = path.join(repoRoot, 'packages', 'pipeline', 'out', 'render');
  mkdirSync(scratch, { recursive: true });
  const props = path.join(scratch, `${id}-linkedin.json`);
  writeFileSync(props, JSON.stringify({ slides: linkedin.slides }));
  const frames = path.join(scratch, `${id}-linkedin-frames`);
  rmSync(frames, { recursive: true, force: true });
  const args = [
    'exec',
    'remotion',
    'render',
    'LinkedInPost',
    frames,
    `--props=${props}`,
    '--sequence',
    '--image-format=jpeg',
    '--jpeg-quality=92',
  ];
  if (opts.scale) args.push(`--scale=${opts.scale}`);
  // Captured, not inherited: an overflow is reported by the page through Remotion's error, and
  // only its line matters here.
  const res = spawnSync('pnpm', args, {
    cwd: path.join(repoRoot, 'packages', 'video'),
    encoding: 'utf8',
    shell: process.platform === 'win32',
    maxBuffer: 64 * 1024 ** 2,
  });
  if (res.status !== 0) {
    const output = `${res.stdout ?? ''}\n${res.stderr ?? ''}`;
    const overflow = overflowLines(output);
    if (overflow.length > 0) {
      throw new Error(`text out of its box in ${id}:\n  ${overflow.join('\n  ')}`);
    }
    throw new Error(
      `Remotion render of the LinkedIn images failed:\n${output.trim().split(/\r?\n/).slice(-15).join('\n')}`,
    );
  }
  // Frames come as element-<n>.jpeg (n from 0); images are 01.jpg, 02.jpg...
  const dir = opts.scale ? path.join(scratch, id, 'linkedin') : p.linkedinDir;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const rendered = readdirSync(frames).filter((f) => /^element-\d+\.jpe?g$/.test(f));
  if (rendered.length !== linkedin.slides.length) {
    throw new Error(`${rendered.length} frames for ${linkedin.slides.length} LinkedIn images`);
  }
  for (const f of rendered) {
    const n = Number(/(\d+)/.exec(f)![1]) + 1;
    const target = path.join(dir, `${String(n).padStart(2, '0')}.jpg`);
    renameSync(path.join(frames, f), target);
    const bytes = statSync(target).size;
    if (bytes > MAX_BYTES) {
      throw new Error(
        `${rel(target)} is ${(bytes / 1024 ** 2).toFixed(1)} MB, over the 5 MB limit`,
      );
    }
  }
  rmSync(frames, { recursive: true, force: true });
  console.log(`-> ${rel(dir)} (${rendered.length} image${rendered.length === 1 ? '' : 's'})`);
  if (opts.scale) return;

  const record: LinkedInRenderRecord = { slides: inputs };
  if (linkedin.as === 'document') {
    await writeSlidesPdf({
      dir: p.linkedinDir,
      out: p.linkedinPdf,
      title: post.title,
      date: post.date,
    });
    record.pdf = pdfInputsOf(inputs, post);
  } else if (existsSync(p.linkedinPdf)) {
    rmSync(p.linkedinPdf);
    console.log(`removed ${rel(p.linkedinPdf)}: the post is published as images`);
  }
  writeRecord(id, record);
  if (staleLinkedInRender(id) === null) setStatus(id, 'rendered');
}
