import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { transitionTiming } from '@reelkit/brand';
import { holdsHighlight, seededRandom, type ReelTimeline } from '@reelkit/schema';
import { repoRoot } from '../paths';
import { bin } from '../tools/registry';
import { analyze, readManifest, type LibraryFile } from './library';

/**
 * Sound plan and mix of a reel (D-034, rules in guidelines/generation.md):
 * - events come from the mascot plan (gags and triggers carry their SFX tag), the transitions,
 *   the automatic hops and taps and the closing; every file is placed so that its first
 *   transient lands on the event, not its start;
 * - two events never start less than 250 ms apart (the script and the mascot gestures win),
 *   nothing lands on the attack of a highlighted word except what the script asks there;
 * - one music loop, faded in and out, ducked under the voice; the mix ends at -14 LUFS.
 */

export interface SoundEvent {
  tag: string;
  file: string;
  /** When the event happens (the file's transient lands here), final time. */
  atMs: number;
  /** When the file starts playing: atMs minus the file's impact. */
  startMs: number;
  gainDb: number;
  /** Cut the file after this long (a gesture that lasts less than the sound). */
  maxMs?: number;
  reason: string;
}

export interface SoundPlan {
  /** Fingerprint of script.json, words.json and mascot.json (render refuses a stale plan). */
  inputs?: string;
  /** Integrated loudness of the reel's voice, LUFS: the reference of every gain (D-041). */
  voiceLufs?: number;
  events: SoundEvent[];
  music?: { file: string; gainDb: number; fadeInMs: number; fadeOutMs: number; author: string };
  durationMs: number;
}

const FRAME_MS = 1000 / 30;
const MIN_GAP_MS = 250;
const ATTACK_GUARD_MS = 150;
/** A quiet file is raised at most this much: more would raise its noise floor too. */
const MAX_BOOST_DB = 12;
/** Integrated loudness of a typical raw voice, when the reel's own voice is not measured. */
export const REFERENCE_VOICE_LUFS = -21;
/**
 * The music loop before ducking sits this far under the voice: about 7 LU under it in the
 * pauses and about 13 under it while the voice speaks (Edoardo: -33 LUFS was too low). Relative
 * to the reel's voice (D-041): Gemini voices come out between -17 and -22 LUFS.
 */
const MUSIC_UNDER_VOICE = -7;

export const musicGainDb = (lufs: number, voiceLufs = REFERENCE_VOICE_LUFS): number =>
  Math.round((voiceLufs + MUSIC_UNDER_VOICE - lufs) * 10) / 10;

/**
 * Per kind of event: target peak (dBFS, before the final loudness pass), the most its loudest
 * 400 ms may reach against the voice's integrated loudness (LU, D-041: by peak alone a dense
 * chime or beep came out up to 11 LU over the voice), and the priority on a clash.
 */
const LEVEL: Record<string, { peak: number; loud: number; priority: number }> = {
  script: { peak: -5, loud: -3, priority: 3 },
  transition: { peak: -8, loud: -4, priority: 2 },
  closing: { peak: -6, loud: -2, priority: 2 },
  auto: { peak: -15, loud: -10, priority: 1 },
};

/** Gain of an effect: its target peak, never louder to the ear than its margin under the voice. */
function effectGainDb(f: LibraryFile, level: keyof typeof LEVEL, voiceLufs: number): number {
  const l = LEVEL[level]!;
  const byPeak = l.peak - f.peakDb;
  const byEar = f.maxMomentary === undefined ? Infinity : voiceLufs + l.loud - f.maxMomentary;
  return Math.round(Math.min(MAX_BOOST_DB, byPeak, byEar) * 10) / 10;
}

interface Want {
  tag: string;
  atMs: number;
  level: keyof typeof LEVEL;
  reason: string;
  /** Allowed on the attack of a highlighted word (a stamp on its word). */
  onWord?: boolean;
  maxMs?: number;
}

/** Collects what should sound, from the timeline and its mascot plan. */
function wants(t: ReelTimeline): Want[] {
  const out: Want[] = [];
  const ms = (frames: number) => frames * FRAME_MS;
  const plan = t.mascot;
  // Scene changes: from the first beat of every new palette.
  let prev: string | undefined;
  t.beats.forEach((b, i) => {
    if (i > 0 && b.palette !== prev) {
      const planned = plan?.transitions.find((x) => x.beat === b.id);
      const kind = planned?.kind ?? 'bloom';
      const tStart = b.startMs - ms(transitionTiming[kind].lead);
      if (kind === 'bloom') {
        out.push({
          tag: 'paper-swoosh',
          atMs: tStart + ms(2),
          level: 'transition',
          reason: `bloom into ${b.id}`,
        });
      } else if (kind === 'cut') {
        out.push({
          tag: 'snip',
          atMs: tStart + ms(2),
          level: 'transition',
          reason: `cut into ${b.id}`,
        });
        out.push({
          tag: 'paper-tear',
          atMs: tStart + ms(10),
          level: 'transition',
          reason: `pieces fall into ${b.id}`,
        });
      } else {
        out.push({
          tag: 'paper-pull',
          atMs: tStart,
          level: 'transition',
          reason: `pull into ${b.id}`,
        });
      }
      if (planned?.trigger === 'blow') {
        out.push({
          tag: 'puff',
          atMs: tStart - 120,
          level: 'script',
          reason: `mascot blows into ${b.id}`,
        });
      }
    }
    prev = b.palette;
  });
  // Mascot gags: the script ones and the automatic hops and taps.
  for (const g of plan?.gags ?? []) {
    if (g.source === 'script' && g.sfx) {
      if (['snip', 'puff', 'paper-pull'].includes(g.sfx)) continue; // sounded with the transition
      out.push({
        tag: g.sfx,
        atMs: g.fromMs,
        level: 'script',
        reason: `${g.kind} in ${g.beat}`,
        onWord: true,
        // Typing and pouring stop with the gesture.
        ...(['typing', 'water'].includes(g.sfx) ? { maxMs: g.toMs - g.fromMs } : {}),
      });
    } else if (g.kind === 'hop') {
      out.push({ tag: 'hop', atMs: g.fromMs + 120, level: 'auto', reason: `hop in ${g.beat}` });
    } else if (g.kind === 'tap') {
      out.push({
        tag: 'tap',
        atMs: g.fromMs + 100,
        level: 'auto',
        reason: `foot tap in ${g.beat}`,
      });
    }
  }
  // Explainer scenes (D-038), timed like the cards of scenes/kit (frames on twos).
  for (const b of t.beats) {
    const s = b.scene;
    if (!s) continue;
    const add = (tag: string, atMs: number, reason: string) =>
      out.push({ tag, atMs, level: 'transition', reason: `${reason} in ${b.id}`, onWord: true });
    if (s.kind === 'counter') {
      const roll = Math.max(ms(12), Math.min(ms(45), b.endMs - s.atMs - ms(4)));
      add('tick', s.atMs + ms(4), 'counter rolls');
      add('stamp', s.atMs + ms(4) + roll, 'counter lands');
    } else if (s.kind === 'stamp') {
      add('stamp', s.atMs + ms(4), `stamp ${s.word}`);
    } else if (s.kind === 'notification') {
      s.lines.forEach((_, i) => add('pop', s.atMs + ms(8 + i * 8), `notification line ${i + 1}`));
    } else if (s.kind === 'choice') {
      add('swish', s.atMs, 'choice cards');
      if (s.pick) add('pop', s.atMs + ms(20), `choice ${s.pick.toUpperCase()}`);
    } else {
      add('swish', s.atMs, `${s.kind} card`);
      // The product scene: the click on the create button, the autofatture sent (D-038).
      if (s.kind === 'app' && s.state === 'review') add('pop', s.atMs + ms(30), 'create button');
      if (s.kind === 'app' && s.state === 'list') add('sting', s.atMs + ms(8), 'autofatture sent');
    }
  } // Closing: the card lands, the logo chimes.
  if (t.outro) {
    // Frames of reel/Outro.tsx: the card lands at 8, the tagline at 24.
    out.push({
      tag: 'pop',
      atMs: t.outro.startMs + ms(9),
      level: 'closing',
      reason: 'closing card',
    });
    out.push({ tag: 'sting', atMs: t.outro.startMs + ms(18), level: 'closing', reason: 'logo' });
  }
  return out.sort((a, b) => a.atMs - b.atMs);
}

export function planSound(
  t: ReelTimeline,
  totalMs: number,
  voiceLufs = REFERENCE_VOICE_LUFS,
): SoundPlan {
  const library = readManifest('sfx').files;
  const rnd = seededRandom(t.postId, 'sound');
  const attacks = t.beats.flatMap((b) =>
    b.units.filter((u) => b.highlight && holdsHighlight(u.text, b.highlight)).map((u) => u.startMs),
  );
  // Spacing: keep the higher priority when two events are closer than 250 ms.
  const chosen: Want[] = [];
  for (const w of wants(t)) {
    if (!w.onWord && attacks.some((a) => Math.abs(a - w.atMs) < ATTACK_GUARD_MS)) continue;
    const clash = chosen.find((c) => Math.abs(c.atMs - w.atMs) < MIN_GAP_MS);
    if (!clash) chosen.push(w);
    else if (LEVEL[w.level]!.priority > LEVEL[clash.level]!.priority)
      chosen.splice(chosen.indexOf(clash), 1, w);
  }
  const lastFile = new Map<string, string>();
  const events: SoundEvent[] = [];
  for (const w of chosen.sort((a, b) => a.atMs - b.atMs)) {
    const variants = library.filter((f) => f.tag === w.tag);
    if (variants.length === 0) continue;
    // Seeded variant, never the same file twice in a row for a tag.
    let pick = variants[Math.floor(rnd() * variants.length)]!;
    if (variants.length > 1 && lastFile.get(w.tag) === pick.file) {
      pick = variants[(variants.indexOf(pick) + 1) % variants.length]!;
    }
    lastFile.set(w.tag, pick.file);
    const startMs = Math.max(0, Math.round(w.atMs - pick.impactMs));
    events.push({
      tag: w.tag,
      file: pick.file,
      atMs: Math.round(w.atMs),
      startMs,
      gainDb: effectGainDb(pick, w.level, voiceLufs),
      ...(w.maxMs && w.maxMs + pick.impactMs < pick.durationMs
        ? { maxMs: w.maxMs + pick.impactMs }
        : {}),
      reason: w.reason,
    });
  }
  const tracks = readManifest('music').files;
  // Own seed: the music stays the same when the events change.
  const pickTrack = seededRandom(t.postId, 'music');
  const track: LibraryFile | undefined = tracks[Math.floor(pickTrack() * tracks.length)];
  return {
    events,
    durationMs: totalMs,
    ...(track
      ? {
          music: {
            file: track.file,
            gainDb: musicGainDb(track.lufs, voiceLufs),
            fadeInMs: 600,
            fadeOutMs: 1400,
            author: track.source.author,
          },
        }
      : {}),
  };
}

/**
 * Mixes voice, events and music into one WAV (48 kHz stereo), music ducked by the voice with a
 * sidechain compressor, then normalized to -14 LUFS integrated, true peak -1.5 dBTP, with a
 * limiter at -2.5 dB for the transients AAC would lift. The loudness pass is linear (measured
 * first, then one gain for the whole reel), so the balance between voice, effects and music
 * stays the one planned here.
 */
export function mixSound(voice: string, plan: SoundPlan, out: string): { lufs: number } {
  const D = (plan.durationMs / 1000).toFixed(3);
  const assets = path.join(repoRoot, 'assets');
  const args = ['-v', 'error', '-y', '-i', voice];
  for (const e of plan.events) args.push('-i', path.join(assets, e.file));
  if (plan.music) {
    const m = plan.music.file;
    args.push('-stream_loop', '-1', '-i', path.isAbsolute(m) ? m : path.join(assets, m));
  }
  const fmt = 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo';
  const parts: string[] = [`[0:a]${fmt},apad=whole_dur=${D},asplit=2[v][key]`];
  const labels = ['[v]'];
  plan.events.forEach((e, i) => {
    const cut = e.maxMs
      ? `,atrim=0:${e.maxMs / 1000},afade=t=out:st=${Math.max(0, e.maxMs - 120) / 1000}:d=0.12`
      : '';
    parts.push(
      `[${i + 1}:a]${fmt}${cut},volume=${e.gainDb}dB,adelay=${e.startMs}|${e.startMs},apad=whole_dur=${D}[s${i}]`,
    );
    labels.push(`[s${i}]`);
  });
  if (plan.music) {
    const m = plan.music;
    const k = plan.events.length + 1;
    const fadeOutStart = (plan.durationMs - m.fadeOutMs) / 1000;
    parts.push(
      `[${k}:a]${fmt},atrim=0:${D},volume=${m.gainDb}dB,afade=t=in:d=${m.fadeInMs / 1000},afade=t=out:st=${fadeOutStart.toFixed(3)}:d=${m.fadeOutMs / 1000}[mus]`,
      // Ducking: the voice pushes the music down about 6 dB while it speaks.
      `[mus][key]sidechaincompress=threshold=0.02:ratio=4:attack=15:release=350:makeup=1[duck]`,
    );
    labels.push('[duck]');
  } else {
    parts.push('[key]anullsink');
  }
  parts.push(
    `${labels.join('')}amix=inputs=${labels.length}:normalize=0:duration=longest,atrim=0:${D}[out]`,
  );
  const pre = out.replace(/\.wav$/, '') + '.pre.wav';
  args.push(
    '-filter_complex',
    parts.join(';'),
    '-map',
    '[out]',
    '-ac',
    '2',
    '-ar',
    '48000',
    '-c:a',
    'pcm_f32le',
    pre,
  );
  const res = spawnSync(bin.ffmpeg, args, { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (res.status !== 0) throw new Error(`ffmpeg mix failed: ${res.stderr.slice(-1500)}`);
  // Two-pass loudnorm: measure, then apply the measured values with linear=true.
  const target = 'I=-14:TP=-1.5:LRA=11';
  const measure = spawnSync(
    bin.ffmpeg,
    ['-hide_banner', '-i', pre, '-af', `loudnorm=${target}:print_format=json`, '-f', 'null', '-'],
    { encoding: 'utf8', maxBuffer: 1 << 26 },
  );
  const json = /\{[^{}]*"input_i"[^{}]*\}/.exec(measure.stderr)?.[0];
  if (!json) throw new Error(`loudnorm measure failed: ${measure.stderr.slice(-800)}`);
  const m = JSON.parse(json) as Record<string, string>;
  // AAC encoding lifts transients (stamps, snips) by up to about 1 dB, so the reel could pass
  // -1 dBTP. A lookahead limiter at -2.5 dB catches the few peaks above it; loudnorm works at
  // 192 kHz, so the limiter sees the peaks between the samples (close to true peak). Latency
  // compensated: the audio stays on the frames.
  const ceiling = 10 ** (-2.5 / 20);
  const apply = `loudnorm=${target}:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,alimiter=limit=${ceiling.toFixed(4)}:level=false:latency=true,aresample=48000`;
  const norm = spawnSync(
    bin.ffmpeg,
    [
      '-v',
      'error',
      '-y',
      '-i',
      pre,
      '-af',
      apply,
      '-ac',
      '2',
      '-ar',
      '48000',
      '-c:a',
      'pcm_s16le',
      out,
    ],
    { encoding: 'utf8', maxBuffer: 1 << 26 },
  );
  if (norm.status !== 0) throw new Error(`loudnorm failed: ${norm.stderr.slice(-800)}`);
  rmSync(pre, { force: true });
  return { lufs: analyze(out).lufs };
}
