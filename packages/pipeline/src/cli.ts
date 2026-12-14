#!/usr/bin/env node
/**
 * Pipeline CLI. Every command is idempotent and reads/writes files only. API keys come from
 * Envergo when a command needs one (secrets.ts, D-046).
 *   pnpm bootstrap [--only ffmpeg,rhubarb,whisper,browser,tts] [--model medium] [--force]
 *   pnpm tools:check [--model medium]
 *   pnpm tts:test [--only kokoro,piper,gemini] [--force]
 *   pnpm pipeline say --text "screen text" --out voice.wav
 *   pnpm pipeline align --audio voice.wav --text "screen text" --out words.json [--model medium]
 * Per post (<content>/posts/<id>/) or ad (<content>/ads/<id>/, D-059: the reel's commands, no cover):
 *   pnpm pipeline tts <id>                  voice.wav from script.json (one Gemini request)
 *   pnpm pipeline align <id> [--tempo 1.05] words.json and the tight voice.wav from voice.raw.wav (D-038);
 *                                           the tempo stays for later aligns until another --tempo (1 removes it)
 *   pnpm pipeline lipsync <id>              mouth.json, the lip sync of voice.wav (Rhubarb)
 *   pnpm pipeline mascot <id>               mascot.json, the mascot choreography (D-032)
 *   pnpm pipeline sound <id>                sound.json: effects and music of the reel (D-034)
 *   pnpm pipeline render <id> [--scale 0.5] out/reel.mp4 (full size sets status rendered; an ad
 *                                           also gets out/feed-4x5.mp4, its copy for the feeds)
 *   pnpm pipeline render <id> --only feed   an ad's out/feed-4x5.mp4 alone, from its fresh reel
 *   pnpm pipeline cover <id> [--scale 0.5] [--force]
 *                                           out/cover.jpg and the published copy out/publish.mp4
 *   pnpm pipeline carousel <id> [--only ig|tiktok|linkedin] [--scale 0.5]
 *                                           out/ig and out/tiktok slides of a carousel post (D-048)
 *                                           and out/linkedin.pdf from the Instagram slides (D-055)
 *   pnpm pipeline linkedin <id> [--scale 0.5]
 *                                           out/linkedin images of a LinkedIn post (D-056), and
 *                                           out/linkedin.pdf when it is published as a document
 *   pnpm pipeline check <id>                self-review: errors and warnings, out/check.json (D-038)
 *   pnpm pipeline ready <id>                check, fresh render, then status ready-for-review
 *   pnpm pipeline audio-fetch [--force]     CC0 sound effects and music from Freesound (D-034)
 *   pnpm pipeline music-test <id> [--force] listening page of CC0 loops under the voice of a post
 *   pnpm pipeline music-pick --keep 1,2,3   kept loops become the music library, the rest rejected
 * The content folder and its private bucket (reelkit.config.json, D-060), one post or all:
 *   pnpm pipeline content status [id]       what is new, changed, behind or forked against the bucket
 *   pnpm pipeline content push [id] [-m "why"] [--allow-removals] [--merge]
 *                                           one revision per changed post, after its blobs
 *   pnpm pipeline content pull [id] [--theirs|--ours] [--from <revision>]
 *                                           the bucket's head into the folder, never over a local edit
 *   pnpm pipeline content log <id>          the revisions of a post, newest first
 *   pnpm pipeline content restore <id> --from <revision> [file...]
 *                                           files of an earlier revision back into the folder
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { alignAudio, type AlignReport } from './align/align';
import { fetchLibrary } from './audio/library';
import { musicTest, pickMusic } from './audio/music-test';
import { bootstrap, check, TOOL_NAMES, type ToolName } from './bootstrap';
import { checkPost, staleRender } from './check/check';
import { openContentStore, runContent, syncContext } from './content/command';
import { pushPost } from './content/sync';
import { renderGrid } from './grid';
import { config, rel } from './paths';
import { renderCarouselPost, staleCarouselRender } from './post/carousel';
import { renderCover, staleCover } from './post/cover';
import { staleFeed, writeFeedVideo } from './post/feed';
import { renderLinkedInPost } from './post/linkedin';
import {
  alignPost,
  lipsyncPost,
  loadPostJson,
  mascotPost,
  postPaths,
  renderPost,
  setStatus,
  soundPost,
  ttsPost,
} from './post/post';
import { WHISPER_MODELS, type WhisperModelName } from './tools/registry';
import { listeningTest } from './tts/listening-test';
import { speechMap, spokenText } from './tts/pronounce';
import type { TtsProviderName } from './tts/types';
import { houseVoice, providerOf } from './tts/voice';

const TTS_PROVIDERS: TtsProviderName[] = ['kokoro', 'piper', 'gemini'];

function parseProviders(raw: string | undefined): TtsProviderName[] {
  if (!raw) return TTS_PROVIDERS;
  const names = raw.split(',').map((s) => s.trim());
  for (const n of names) {
    if (!(TTS_PROVIDERS as string[]).includes(n)) {
      throw new Error(`Unknown TTS provider "${n}". Use: ${TTS_PROVIDERS.join(', ')}`);
    }
  }
  return names as TtsProviderName[];
}

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    only: { type: 'string' },
    model: { type: 'string' },
    force: { type: 'boolean', default: false },
    audio: { type: 'string' },
    text: { type: 'string' },
    out: { type: 'string' },
    scale: { type: 'string' },
    keep: { type: 'string' },
    tempo: { type: 'string' },
    from: { type: 'string' },
    count: { type: 'string' },
    message: { type: 'string', short: 'm' },
    'allow-removals': { type: 'boolean', default: false },
    merge: { type: 'boolean', default: false },
    theirs: { type: 'boolean', default: false },
    ours: { type: 'boolean', default: false },
  },
});

function printReport(report: AlignReport, out: string): void {
  console.log(
    `${report.words.length} words, ${(report.heardRatio * 100).toFixed(0)}% heard, ` +
      `${report.issues.length} to check -> ${rel(out)}`,
  );
  for (const i of report.issues) console.log(`  #${i.index} "${i.word}" heard "${i.heard ?? ''}"`);
}

function postIdArg(): string {
  const id = positionals[1];
  if (!id) throw new Error(`${positionals[0]} needs a post id (folder name in <content>/posts)`);
  return id;
}

function parseModel(raw: string | undefined): WhisperModelName {
  const model = raw ?? process.env.WHISPER_MODEL ?? 'medium';
  if (!(WHISPER_MODELS as readonly string[]).includes(model)) {
    throw new Error(`Unknown whisper model "${model}". Use one of: ${WHISPER_MODELS.join(', ')}`);
  }
  return model as WhisperModelName;
}

function parseOnly(raw: string | undefined): ToolName[] {
  if (!raw) return [...TOOL_NAMES];
  const names = raw.split(',').map((s) => s.trim());
  for (const n of names) {
    if (!(TOOL_NAMES as readonly string[]).includes(n)) {
      throw new Error(`Unknown tool "${n}". Use: ${TOOL_NAMES.join(', ')}`);
    }
  }
  return names as ToolName[];
}

async function main(): Promise<void> {
  const [command] = positionals;
  switch (command) {
    case 'bootstrap':
      await bootstrap({
        only: parseOnly(values.only),
        model: parseModel(values.model),
        force: values.force ?? false,
      });
      return;
    case 'tools-check':
      if (!check(parseModel(values.model))) process.exitCode = 1;
      return;
    case 'tts-test':
      await listeningTest({ only: parseProviders(values.only), force: values.force ?? false });
      return;
    case 'say': {
      if (!values.text || !values.out) throw new Error('say needs --text and --out');
      const voice = houseVoice();
      const text = spokenText(speechMap(values.text));
      console.log(`${voice.provider} ${voice.model} ${voice.voice}: ${text}`);
      const r = await providerOf(voice).synthesize({
        text,
        out: path.resolve(values.out),
        voice: voice.voice,
        style: voice.style,
      });
      console.log(`${(r.durationMs / 1000).toFixed(1)} s -> ${rel(r.file)}`);
      return;
    }
    case 'align': {
      if (positionals[1]) {
        const id = postIdArg();
        const tempo = values.tempo ? Number(values.tempo) : undefined;
        const report = await alignPost(id, parseModel(values.model), { tempo });
        const t = report.tightened;
        console.log(
          `tight voice ${(report.durationMs / 1000).toFixed(1)} s: ${t?.cuts ?? 0} pauses cut, ` +
            `${t?.removedMs ?? 0} ms removed, tempo ${t?.tempo ?? 1}`,
        );
        printReport(report, postPaths(id).words);
        return;
      }
      if (!values.audio || !values.text || !values.out) {
        throw new Error('align needs a post id, or --audio, --text and --out');
      }
      const out = path.resolve(values.out);
      printReport(
        await alignAudio({
          audio: path.resolve(values.audio),
          text: values.text,
          out,
          model: parseModel(values.model),
        }),
        out,
      );
      return;
    }
    case 'lipsync': {
      const id = postIdArg();
      const track = lipsyncPost(id);
      const counts = new Map<string, number>();
      for (const c of track.cues) counts.set(c.shape, (counts.get(c.shape) ?? 0) + 1);
      console.log(
        `${track.cues.length} mouth cues (${[...counts].map(([s, n]) => `${s} ${n}`).join(', ')}) -> ${rel(postPaths(id).mouth)}`,
      );
      return;
    }
    case 'mascot': {
      const id = postIdArg();
      const plan = mascotPost(id);
      const count = (src: string) => plan.gags.filter((g) => g.source === src).length;
      console.log(
        `${plan.moves.length} moves, ${plan.cues.length} cues, gags ${count('script')} script + ${count('auto')} auto, ` +
          `triggers ${
            plan.transitions
              .filter((t) => t.trigger)
              .map((t) => `${t.beat} ${t.trigger}`)
              .join(', ') || 'none'
          }, ` +
          `stretch ${plan.stretch.map((x) => `+${x.addMs} ms at ${x.atMs}`).join(', ') || 'none'} -> ${rel(postPaths(id).mascot)}`,
      );
      return;
    }
    case 'sound': {
      const id = postIdArg();
      const plan = soundPost(id);
      for (const e of plan.events) {
        console.log(
          `  ${(e.atMs / 1000).toFixed(2)} s  ${e.tag.padEnd(12)} ${e.gainDb} dB  ${e.reason}`,
        );
      }
      console.log(
        `${plan.events.length} sounds, music ${plan.music ? `${plan.music.file} by ${plan.music.author}` : 'none'} -> ${rel(postPaths(id).sound)}`,
      );
      return;
    }
    case 'music-test':
      await musicTest(postIdArg(), { force: values.force ?? false });
      return;
    case 'music-pick':
      if (!values.keep) throw new Error('music-pick needs --keep with the Freesound ids to keep');
      pickMusic(values.keep.split(',').map((x) => Number(x.trim())));
      return;
    case 'audio-fetch':
      await fetchLibrary({ force: values.force ?? false });
      return;
    case 'tts':
      await ttsPost(postIdArg());
      return;
    case 'check':
    case 'ready': {
      const id = postIdArg();
      const findings = await checkPost(id);
      const out = path.join(postPaths(id).dir, 'out', 'check.json');
      mkdirSync(path.dirname(out), { recursive: true });
      writeFileSync(out, JSON.stringify(findings, null, 2) + '\n');
      for (const level of ['error', 'warning'] as const) {
        const list = findings.filter((f) => f.level === level);
        console.log(`${list.length} ${level}${list.length === 1 ? '' : 's'}`);
        for (const f of list)
          console.log(`  ${f.code}${f.beat ? ` (${f.beat})` : ''}: ${f.message}`);
      }
      const errors = findings.filter((f) => f.level === 'error').length;
      if (command === 'check') {
        if (errors > 0) process.exitCode = 1;
        return;
      }
      // reelkit holds no editorial decision (they live in Redo): any post that passes is ready.
      // With errors the render is not looked at: a post that fails its check (an invalid
      // carousel.json among them) stops at the findings above.
      const format = loadPostJson(id).format;
      const carousel = format === 'carousel';
      // A LinkedIn post's stale images and stale reused media are errors of its own check
      // (`render-stale`, `reuse-stale`), so a LinkedIn post without errors is fresh.
      const stale =
        errors > 0 || format === 'linkedin'
          ? null
          : carousel
            ? staleCarouselRender(id)
            : (staleRender(id) ??
              // An ad also needs its feed copy cut from this very reel (D-059).
              (format === 'ad' && staleFeed(id) ? 'feed-4x5.mp4' : null));
      // A reel also needs a fresh cover (D-051), looked at once its video is fresh.
      const staleCov = errors > 0 || format !== 'reel' || stale ? null : staleCover(id);
      if (staleCov) {
        console.log(
          `cover: out/${staleCov} is missing or older than its inputs, run \`pipeline cover ${id}\``,
        );
      }
      if (errors > 0 || stale || staleCov) {
        if (stale === 'linkedin')
          console.log(
            `render: out/linkedin.pdf is missing or older than carousel.json, run \`pipeline carousel ${id} --only linkedin\``,
          );
        else if (stale && carousel)
          console.log(
            `render: the ${stale} slides are missing or older than carousel.json, run \`pipeline carousel ${id}\``,
          );
        else if (stale === 'feed-4x5.mp4')
          console.log(
            `render: out/feed-4x5.mp4 is missing or older than out/reel.mp4, run \`pipeline render ${id} --only feed\``,
          );
        else if (stale)
          console.log(
            `render: ${stale === 'reel.mp4' ? 'no out/reel.mp4' : `${stale} changed since out/reel.mp4 was rendered`}, run \`pipeline render ${id}\``,
          );
        console.log(`not ready: status stays ${loadPostJson(id).status}`);
        process.exitCode = 1;
        return;
      }
      setStatus(id, 'ready-for-review');
      console.log(
        format === 'ad'
          ? `${id} -> ready-for-review (an ad goes to the ads team: out/reel.mp4 and out/feed-4x5.mp4)`
          : `${id} -> ready-for-review (review and schedule happen in Redo)`,
      );
      // A ready post is kept in the private bucket at once (D-060); the status stays changed
      // when the push fails, and the message says what to run.
      if (config.content.storage.kind === 's3') {
        try {
          const kind = path.basename(path.dirname(postPaths(id).dir));
          const r = await pushPost(
            syncContext(openContentStore()),
            `${kind === 'ads' ? 'ads' : 'posts'}/${id}`,
            { message: 'ready-for-review' },
          );
          console.log(
            r.revision
              ? `pushed: revision ${r.revision.slice(0, 6)} (${r.uploaded} files uploaded)`
              : 'pushed: nothing new',
          );
        } catch (err) {
          console.log(
            `not pushed: ${err instanceof Error ? err.message : String(err)}, run \`pipeline content push ${id}\``,
          );
          process.exitCode = 1;
        }
      }
      return;
    }
    case 'content': {
      process.exitCode = await runContent(
        positionals[1],
        positionals[2],
        {
          message: values.message,
          allowRemovals: values['allow-removals'],
          merge: values.merge,
          theirs: values.theirs,
          ours: values.ours,
          from: values.from,
        },
        positionals.slice(3),
      );
      return;
    }
    case 'render': {
      const id = postIdArg();
      const format = loadPostJson(id).format;
      // An ad is rendered as a reel, and also gets its 4:5 copy (D-059).
      if (format !== 'reel' && format !== 'ad')
        throw new Error(`${id} is a ${format}: run \`pipeline ${format} ${id}\``);
      if (values.only !== undefined) {
        if (values.only !== 'feed' || format !== 'ad')
          throw new Error(`render takes --only feed, and only for an ad`);
        // The 4:5 copy alone, from the reel as it is (not in git: a new PC makes it again).
        // The reel and the status stay as they are.
        const stale = staleRender(id);
        if (stale)
          throw new Error(
            `${stale === 'reel.mp4' ? 'no fresh out/reel.mp4' : `${stale} changed since out/reel.mp4 was rendered`}: run \`pipeline render ${id}\``,
          );
        writeFeedVideo(id);
        console.log(`-> ${rel(postPaths(id).feed)}`);
        return;
      }
      const scale = values.scale ? Number(values.scale) : undefined;
      renderPost(id, { scale });
      // A scaled render is a check: it never makes the feed copy.
      if (format === 'ad' && !scale) {
        writeFeedVideo(id);
        console.log(`-> ${rel(postPaths(id).feed)}`);
      }
      return;
    }
    case 'linkedin': {
      await renderLinkedInPost(postIdArg(), {
        scale: values.scale ? Number(values.scale) : undefined,
      });
      return;
    }
    case 'cover': {
      const id = postIdArg();
      const format = loadPostJson(id).format;
      if (format === 'linkedin') {
        throw new Error(
          `${id} is a LinkedIn post: its first image is its cover, run \`pipeline linkedin ${id}\``,
        );
      }
      if (format === 'ad') {
        throw new Error(
          `${id} is an ad: it has no cover, the ads team picks a frame in Ads Manager`,
        );
      }
      renderCover(id, {
        scale: values.scale ? Number(values.scale) : undefined,
        force: values.force,
      });
      return;
    }
    case 'grid': {
      const { findings } = renderGrid({
        from: values.from,
        count: values.count ? Number(values.count) : undefined,
      });
      console.log(findings.length === 0 ? 'grid: no findings' : `${findings.length} grid findings`);
      for (const f of findings) console.log(`  ${f}`);
      return;
    }
    case 'carousel': {
      const only = values.only;
      if (only !== undefined && only !== 'ig' && only !== 'tiktok' && only !== 'linkedin') {
        throw new Error(`--only takes ig, tiktok or linkedin, not "${only}"`);
      }
      await renderCarouselPost(postIdArg(), {
        only,
        scale: values.scale ? Number(values.scale) : undefined,
      });
      return;
    }
    default:
      console.error(
        `Unknown command "${command ?? ''}". ` +
          'Commands: bootstrap, tools-check, tts-test, say, tts, align, lipsync, mascot, sound, render, cover, carousel, linkedin, grid, check, ready, content, audio-fetch, music-test, music-pick',
      );
      process.exitCode = 1;
  }
}

main().catch((err: unknown) => {
  console.error(`\nerror: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});
