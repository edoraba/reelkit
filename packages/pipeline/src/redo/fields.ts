import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import type { LinkedIn, Post } from '@reelkit/schema';

/**
 * What reelkit writes into a document of Redo's space `refattura-social` (publishing spec, "The
 * Redo space and its three types"): the field values of `post.json` and the media of `out/`.
 */
export type RedoType = 'reel' | 'carousel' | 'linkedin';

/** A field value as `PUT .../fields/:field` takes it: JSON, or markdown for a rich text. */
export interface FieldValue {
  format: 'json' | 'markdown';
  value: unknown;
}

/** A media or gallery field and the files it holds, as absolute paths, in order. */
export interface MediaSlot {
  field: string;
  files: string[];
  many: boolean;
}

export interface PostForRedo {
  type: RedoType;
  /** Written on every push. */
  fields: Record<string, FieldValue>;
  media: MediaSlot[];
  /** Written only when reelkit creates the document; Redo's afterwards (the channels). */
  createOnly: Record<string, FieldValue>;
}

const json = (value: unknown): FieldValue => ({ format: 'json', value });
const markdown = (value: string): FieldValue => ({ format: 'markdown', value });

/** The offset of Europe/Rome at that day's midnight, as `+01:00` or `+02:00`. */
function romeOffset(date: string): string {
  // At 00:00 UTC Rome is already past its own midnight and still before any change of time,
  // which happens at 01:00 UTC: the offset is the one of midnight in Rome.
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Rome',
    timeZoneName: 'longOffset',
  }).formatToParts(new Date(`${date}T00:00:00Z`));
  const name = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
  const offset = name.replace(/^GMT/, '');
  return offset === '' ? '+00:00' : offset;
}

/** The `.jpg` files of a folder, sorted; none when the folder is missing. */
function jpgs(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith('.jpg'))
    .sort()
    .map((f) => path.join(dir, f));
}

const one = (field: string, file: string): MediaSlot => ({ field, files: [file], many: false });
const many = (field: string, files: string[]): MediaSlot => ({ field, files, many: true });

function linkedinMedia(post: Post, linkedin: LinkedIn | null, dirOf: (id: string) => string) {
  if (!linkedin) return [];
  if ('reuse' in linkedin) {
    const out = path.join(dirOf(linkedin.reuse.post), 'out');
    return linkedin.reuse.media === 'video'
      ? [one('video', path.join(out, 'publish.mp4'))]
      : [
          one('document', path.join(out, 'linkedin.pdf')),
          one('thumbnail', path.join(out, 'ig', '01.jpg')),
        ];
  }
  const out = path.join(dirOf(post.id), 'out');
  return linkedin.as === 'document'
    ? [
        one('document', path.join(out, 'linkedin.pdf')),
        one('thumbnail', path.join(out, 'linkedin', '01.jpg')),
      ]
    : [many('images', jpgs(path.join(out, 'linkedin')))];
}

/**
 * The fields and media of a post for Redo. `warnings` are the check's warnings, shown to the
 * reviewer in `reviewNotes`; `dirOf` gives a post's folder (a LinkedIn reuse reads another post's).
 */
export function redoFieldsOf(input: {
  post: Post;
  linkedin: LinkedIn | null;
  dirOf: (id: string) => string;
  warnings: string[];
}): PostForRedo {
  const { post, linkedin, dirOf, warnings } = input;
  if (post.format === 'ad') throw new Error(`${post.id}: an ad never goes to Redo (D-059)`);
  const fields: Record<string, FieldValue> = {
    title: json(post.title),
    caption: json(post.caption),
    hashtags: json(post.hashtags.map((tag, i) => ({ _key: `k${i}`, tag }))),
    sourceLine: json(post.sourceLine ?? null),
    reelkitId: json(post.id),
    goal: json(post.goal),
    suggestedDate: json(`${post.date}T00:00:00${romeOffset(post.date)}`),
    sources: markdown(post.sources.map((s) => `- [${s.title}](${s.url}), ${s.checked}`).join('\n')),
    reviewNotes: markdown(warnings.map((w) => `- ${w}`).join('\n')),
  };
  const out = path.join(dirOf(post.id), 'out');
  const channels = { channels: json(['instagram', 'tiktok']) };
  if (post.format === 'reel') {
    return {
      type: 'reel',
      fields: { ...fields, rubric: json(post.rubric ?? null) },
      media: [
        one('video', path.join(out, 'publish.mp4')),
        one('cover', path.join(out, 'cover.jpg')),
      ],
      createOnly: channels,
    };
  }
  if (post.format === 'carousel') {
    return {
      type: 'carousel',
      fields: { ...fields, rubric: json(post.rubric ?? null) },
      media: [
        many('slides', jpgs(path.join(out, 'ig'))),
        many('slidesTiktok', jpgs(path.join(out, 'tiktok'))),
      ],
      createOnly: channels,
    };
  }
  // A LinkedIn post holds one kind of media, or none: the fields of the other kinds are cleared,
  // or Redo would still publish the media of an earlier push (images first, then the document).
  const media = linkedinMedia(post, linkedin, dirOf);
  const used = new Set(media.map((m) => m.field));
  const cleared = Object.fromEntries(
    LINKEDIN_MEDIA.filter((f) => !used.has(f)).map((f) => [f, json(null)]),
  );
  return {
    type: 'linkedin',
    fields: { ...fields, audience: json(post.audience ?? null), ...cleared },
    media,
    createOnly: {},
  };
}

const LINKEDIN_MEDIA = ['images', 'document', 'thumbnail', 'video'];
const MEDIA_FIELDS = new Set(['video', 'cover', 'slides', 'slidesTiktok', ...LINKEDIN_MEDIA]);

/**
 * The fields of a post whose value goes out on the channels (Redo's social-request): the texts,
 * every media field, and the title, which is TikTok's title of a carousel and a LinkedIn
 * document's title (a reel's title is internal).
 */
export function publishedFields(p: PostForRedo): string[] {
  const names = [...Object.keys(p.fields), ...p.media.map((m) => m.field)];
  return names.filter(
    (f) =>
      f === 'caption' ||
      f === 'hashtags' ||
      f === 'sourceLine' ||
      MEDIA_FIELDS.has(f) ||
      (f === 'title' && p.type !== 'reel'),
  );
}
