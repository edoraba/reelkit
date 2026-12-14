import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { outroPalette, outroTiming } from '@reelkit/brand';
import {
  holdsHighlight,
  MascotPlan,
  MouthTrack,
  Post,
  ReelTimeline,
  Script,
  type PostStatus,
} from '@reelkit/schema';
import { alignAudio, type AlignReport } from '../align/align';
import { analyze } from '../audio/library';
import { mixSound, planSound, type SoundPlan } from '../audio/sound';
import { shiftMs, stretchVoice, type Stretch } from '../audio/stretch';
import { cutVoice, MAX_TEMPO, shiftByCuts, tightenCuts } from '../audio/tighten';
import { closeInPauses, rhubarb } from '../lipsync/lipsync';
import { planMascot } from '../mascot/plan';
import { writeJson } from '../json';
import { contentDir, rel, repoRoot } from '../paths';
import type { WhisperModelName } from '../tools/registry';
import { speechMap, spokenText, type SpeechUnit } from '../tts/pronounce';
import { houseVoice, providerOf } from '../tts/voice';

/**
 * The folder of a post, <content>/posts/<id>/, or of an ad, <content>/ads/<id>/ (D-059). Every
 * scanner of posts (grid, the LinkedIn duplicate check, the hand-off to Redo) reads
 * <content>/posts/ only, so an ad never reaches them. An id may live in one of the two only.
 */
export function postDir(id: string): string {
  const post = path.join(contentDir, 'posts', id);
  const ad = path.join(contentDir, 'ads', id);
  if (!existsSync(ad)) return post;
  if (existsSync(post))
    throw new Error(`${id} exists in <content>/posts and in <content>/ads: rename one`);
  return ad;
}

/**
 * A post or ad folder (`postDir`): post.json and script.json written by Claude Code, then
 * voice.wav (tts), words.json (align) and out/reel.mp4 (render), each step reading the
 * previous files only.
 */
export function postPaths(id: string) {
  const dir = postDir(id);
  return {
    dir,
    post: path.join(dir, 'post.json'),
    script: path.join(dir, 'script.json'),
    /** The voice as the TTS returned it; `voice.wav` is the tightened one (D-038). */
    rawVoice: path.join(dir, 'voice.raw.wav'),
    voice: path.join(dir, 'voice.wav'),
    words: path.join(dir, 'words.json'),
    mascot: path.join(dir, 'mascot.json'),
    mouth: path.join(dir, 'mouth.json'),
    sound: path.join(dir, 'sound.json'),
    reel: path.join(dir, 'out', 'reel.mp4'),
    /** Fingerprints of the inputs of the last full render (D-038). */
    renderRecord: path.join(dir, 'out', 'render.json'),
    /** A reel's cover (D-051) and what it was made from, with the TikTok cover frame. */
    cover: path.join(dir, 'out', 'cover.jpg'),
    coverRecord: path.join(dir, 'out', 'cover.json'),
    /** The reel as published: the cover on its first frames (publishing spec). Not in git. */
    publish: path.join(dir, 'out', 'publish.mp4'),
    /** An ad's copy for Meta's feeds (D-059): the centered 4:5 of the reel. Not in git. */
    feed: path.join(dir, 'out', 'feed-4x5.mp4'),
    /** A carousel post (D-048): its slides, and the slides rendered for each platform. */
    carousel: path.join(dir, 'carousel.json'),
    igDir: path.join(dir, 'out', 'ig'),
    tiktokDir: path.join(dir, 'out', 'tiktok'),
    /**
     * The LinkedIn document: a carousel's Instagram slides (publishing spec), or a LinkedIn
     * post's images published `as: "document"` (LinkedIn post spec). Not in git.
     */
    linkedinPdf: path.join(dir, 'out', 'linkedin.pdf'),
    /** A LinkedIn post (D-056): its creative, and its rendered images. The images are not in git. */
    linkedin: path.join(dir, 'linkedin.json'),
    linkedinDir: path.join(dir, 'out', 'linkedin'),
  };
}

function readJson(file: string): unknown {
  if (!existsSync(file)) throw new Error(`Missing ${rel(file)}`);
  return JSON.parse(readFileSync(file, 'utf8'));
}

/**
 * An ad lives in <content>/ads and only an ad does (D-059): the scanners of <content>/posts (grid,
 * the hand-off to Redo) must never meet an ad, and a post in <content>/ads would never be sent.
 */
function checkFolder(id: string, dir: string, post: Post): void {
  const inAds = path.basename(path.dirname(dir)) === 'ads';
  if (post.format === 'ad' && !inAds)
    throw new Error(`${id} is an ad: move it to <content>/ads/${id}`);
  if (post.format !== 'ad' && inAds)
    throw new Error(
      `${id} is a ${post.format}, not an ad: move it to <content>/posts/${id} (<content>/ads holds only ads)`,
    );
}

/** post.json alone: every post has it, reels and carousels. */
export function loadPostJson(id: string): Post {
  const p = postPaths(id);
  const post = Post.parse(readJson(p.post));
  if (post.id !== id) throw new Error(`Post id mismatch in ${rel(p.dir)}: folder and post.json`);
  checkFolder(id, p.dir, post);
  return post;
}

export function loadPost(id: string): { post: Post; script: Script } {
  const p = postPaths(id);
  const post = loadPostJson(id);
  const script = Script.parse(readJson(p.script));
  if (post.id !== id || script.postId !== id) {
    throw new Error(
      `Post id mismatch in ${rel(p.dir)}: folder, post.json and script.json must agree`,
    );
  }
  return { post, script };
}

/** Sets the status of a post; review, schedule and publication are Redo's, never set here. */
export function setStatus(
  id: string,
  status: Extract<PostStatus, 'scripted' | 'rendered' | 'ready-for-review' | 'sent'>,
): void {
  writeJson(postPaths(id).post, { ...loadPostJson(id), status });
}

/** Screen units of every beat, tagged with the beat id, in reading order. */
export function beatUnits(script: Script): Array<SpeechUnit & { beat: string }> {
  return script.beats.flatMap((b) => speechMap(b.say).map((u) => ({ ...u, beat: b.id })));
}

/** One request to the house voice for the whole script (D-029: about 10 requests a day). */
export async function ttsPost(id: string): Promise<void> {
  const { script } = loadPost(id);
  const voice = houseVoice();
  const text = spokenText(beatUnits(script));
  const r = await providerOf(voice).synthesize({
    text,
    out: postPaths(id).rawVoice,
    voice: voice.voice,
    style: voice.style,
  });
  console.log(`${voice.voice}: ${(r.durationMs / 1000).toFixed(1)} s -> ${rel(r.file)}`);
}

/**
 * Aligns the raw voice, then tightens it (D-038): writes the tight voice.wav and words.json in
 * tight time. A post from before D-038 has only voice.wav: it becomes the raw voice once.
 */
export async function alignPost(
  id: string,
  model: WhisperModelName,
  opts: { tempo?: number } = {},
): Promise<AlignReport> {
  const { script } = loadPost(id);
  const p = postPaths(id);
  if (!existsSync(p.rawVoice)) {
    if (!existsSync(p.voice)) throw new Error(`No voice yet: run \`pnpm pipeline tts ${id}\``);
    renameSync(p.voice, p.rawVoice);
  }
  // A speed-up approved by ear stays until another --tempo replaces it (1 removes it).
  const kept = existsSync(p.words)
    ? (JSON.parse(readFileSync(p.words, 'utf8')) as AlignReport).tightened?.tempo
    : undefined;
  const tempo = opts.tempo ?? kept ?? 1;
  if (!Number.isFinite(tempo) || tempo < 1 || tempo > MAX_TEMPO) {
    throw new Error(`tempo ${opts.tempo ?? kept} outside 1 to ${MAX_TEMPO}`);
  }
  const scratch = path.join(repoRoot, 'packages', 'pipeline', 'out', 'align', `${id}.raw.json`);
  const raw = await alignAudio({
    audio: p.rawVoice,
    units: beatUnits(script),
    out: scratch,
    model,
  });
  // Pauses are only ever shortened: silence put into a single-take voice breaks it (D-042).
  const cuts = tightenCuts(raw);
  // An ad's silence before the voice (D-059): every later step reads it from voice.wav and words.json.
  const delayMs = script.voiceDelayMs ?? 0;
  const { durationMs } = cutVoice(p.rawVoice, p.voice, cuts, tempo, delayMs);
  const report: AlignReport = {
    ...shiftByCuts(raw, cuts, tempo, delayMs),
    durationMs,
    inputs: wordsInputsOf(id),
    tightened: {
      cuts: cuts.length,
      removedMs: cuts.reduce((s, c) => s + c.removeMs, 0),
      tempo,
      ...(delayMs > 0 ? { delayMs } : {}),
    },
  };
  writeFileSync(p.words, JSON.stringify(report, null, 2) + '\n');
  return report;
}

/** How long before the first frame the hook's card starts entering, so frame 0 moves. */
const HOOK_LEAD_MS = 67;

/** Builds the timeline the Reel composition renders. */
export function timelineOf(id: string, audio: string, mascot?: MascotPlan): ReelTimeline {
  const { post, script } = loadPost(id);
  const report = shiftReport(readJson(postPaths(id).words) as AlignReport, mascot?.stretch ?? []);
  const beats = script.beats.map((b) => {
    const units = report.screen.filter((u) => u.beat === b.id);
    if (units.length === 0) throw new Error(`Beat ${b.id} has no timed words: re-run align`);
    return {
      id: b.id,
      palette: b.palette,
      highlight: b.highlight,
      pose: b.mascot?.pose,
      startMs: units[0]!.startMs,
      endMs: 0,
      units: units.map((u) => ({ text: u.text, startMs: u.startMs, endMs: u.endMs })),
    };
  });
  beats.forEach((b, i) => (b.endMs = beats[i + 1]?.startMs ?? report.durationMs));
  // Explainer scenes (D-038): enter on their word, leave at the end of their beat (or of the
  // `until` beat), cut by the next scene or the next palette change.
  const withScenes = beats.map((b, i) => {
    const scene = script.beats[i]!.scene;
    if (!scene) return b;
    const at = scene.at
      ? b.units.find((u) => holdsHighlight(u.text, scene.at!))?.startMs
      : undefined;
    const last = scene.until ? beats.findIndex((x) => x.id === scene.until) : i;
    let untilMs = beats[last]!.endMs;
    for (let j = i + 1; j < beats.length; j++) {
      if (script.beats[j]!.scene || beats[j]!.palette !== b.palette) {
        untilMs = Math.min(untilMs, beats[j]!.startMs);
        break;
      }
    }
    // The hook's card is already moving on the first frame (D-038: no static opening).
    const enter = at ?? (i === 0 ? -HOOK_LEAD_MS : b.startMs);
    return { ...b, scene: { ...scene, atMs: enter, untilMs } };
  });
  // The voice speaks between pauses: those stretches move the mouth.
  const speech: Array<{ startMs: number; endMs: number }> = [];
  for (const w of report.words) {
    const last = speech.at(-1);
    const pauseBetween =
      last && report.pauses.some((q) => q.startMs >= last.endMs - 30 && q.endMs <= w.startMs + 30);
    if (last && !pauseBetween) last.endMs = w.endMs;
    else speech.push({ startMs: w.startMs, endMs: w.endMs });
  }
  return ReelTimeline.parse({
    postId: id,
    audio,
    durationMs: report.durationMs,
    beats: withScenes,
    speech,
    // Closing with the logo after the last word (D-033).
    outro: {
      startMs: report.words.at(-1)!.endMs + outroTiming.gapMs,
      durationMs: outroTiming.durationMs,
      palette: outroPalette(beats.at(-1)!.palette),
    },
    ...(mascot ? { mascot } : {}),
    ...(post.format === 'ad' ? { ad: true } : {}),
  });
}

/** The alignment moved to the final timeline: every time after a stretch is pushed later. */
function shiftReport(report: AlignReport, stretch: readonly Stretch[]): AlignReport {
  if (stretch.length === 0) return report;
  const sh = (ms: number) => Math.round(shiftMs(ms, stretch));
  const span = <T extends { startMs: number; endMs: number }>(x: T): T => ({
    ...x,
    startMs: sh(x.startMs),
    endMs: sh(x.endMs),
  });
  return {
    ...report,
    durationMs: report.durationMs + stretch.reduce((s, x) => s + x.addMs, 0),
    screen: report.screen.map(span),
    words: report.words.map(span),
    // A pause that holds an insertion grows by it.
    pauses: report.pauses.map((q) => ({
      startMs: sh(q.startMs),
      endMs: Math.round(shiftMs(q.endMs, stretch)),
    })),
  };
}

/**
 * Renders out/reel.mp4: puts the voice in the Remotion public folder (assets/.scratch,
 * gitignored), stretched by the mascot plan when there is one (D-032), writes the timeline as
 * props and runs the Reel composition.
 */
export function renderPost(id: string, opts: { scale?: number } = {}): void {
  const p = postPaths(id);
  const audio = `.scratch/${id}/voice.wav`;
  const publicCopy = path.join(repoRoot, 'assets', audio);
  const mascot = existsSync(p.mascot) ? MascotPlan.parse(readJson(p.mascot)) : undefined;
  if (mascot?.inputs && mascot.inputs !== inputsOf(id)) {
    throw new Error(
      `mascot.json of ${id} was planned on an older script.json or words.json: run "pnpm pipeline mascot ${id}" again`,
    );
  }
  stretchVoice(p.voice, publicCopy, mascot?.stretch ?? []);
  let timeline = timelineOf(id, audio, mascot);
  // Voice, sound effects and music in one track (D-034), when the post has a sound plan.
  if (existsSync(p.sound)) {
    const sound = readJson(p.sound) as SoundPlan;
    if (sound.inputs !== soundInputsOf(id)) {
      throw new Error(
        `sound.json of ${id} was planned on an older script, words or mascot plan: run "pnpm pipeline sound ${id}" again`,
      );
    }
    const mix = `.scratch/${id}/mix.wav`;
    const { lufs } = mixSound(publicCopy, sound, path.join(repoRoot, 'assets', mix));
    console.log(
      `mix: ${sound.events.length} sounds, music ${sound.music?.file ?? 'none'}, ${lufs} LUFS`,
    );
    timeline = { ...timeline, audio: mix };
  } else {
    console.log(`no sound.json: voice only (run "pnpm pipeline sound ${id}")`);
  }
  // Lip sync, moved by the same stretches as the voice; without it the mouth flaps in speech.
  if (existsSync(p.mouth)) {
    const track = MouthTrack.parse(readJson(p.mouth));
    if (track.inputs !== mouthInputsOf(id)) {
      throw new Error(
        `mouth.json of ${id} was made from an older voice.wav or words.json: run "pnpm pipeline lipsync ${id}" again`,
      );
    }
    const stretch = mascot?.stretch ?? [];
    const sh = (ms: number) => Math.round(shiftMs(ms, stretch));
    timeline = {
      ...timeline,
      mouth: track.cues.map((c) => ({ ...c, startMs: sh(c.startMs), endMs: sh(c.endMs) })),
    };
  } else {
    console.log(`no mouth.json: generic mouth (run "pnpm pipeline lipsync ${id}")`);
  }
  const props = path.join(repoRoot, 'packages', 'pipeline', 'out', 'render', `${id}.json`);
  mkdirSync(path.dirname(props), { recursive: true });
  writeFileSync(props, JSON.stringify(timeline));
  // A scaled render is a check: it goes to the gitignored pipeline output, never over the reel.
  const file = opts.scale
    ? path.join(repoRoot, 'packages', 'pipeline', 'out', 'render', `${id}-x${opts.scale}.mp4`)
    : p.reel;
  mkdirSync(path.dirname(file), { recursive: true });
  const args = ['exec', 'remotion', 'render', 'Reel', file, `--props=${props}`];
  if (opts.scale) args.push(`--scale=${opts.scale}`);
  const res = spawnSync('pnpm', args, {
    cwd: path.join(repoRoot, 'packages', 'video'),
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (res.status !== 0) throw new Error('Remotion render failed');
  if (!opts.scale) {
    writeFileSync(p.renderRecord, JSON.stringify({ inputs: renderInputsOf(id) }, null, 2) + '\n');
    setStatus(id, 'rendered');
  }
  console.log(`-> ${rel(file)}`);
}

/**
 * Plans the mascot of a post (D-032) and writes mascot.json. Throws with every problem the
 * planner found; warnings (a trigger without room) are printed.
 */
export function mascotPost(id: string): MascotPlan {
  const { script } = loadPost(id);
  const report = readJson(postPaths(id).words) as AlignReport;
  const { plan, problems, warnings } = planMascot({ script, report, seed: id });
  plan.inputs = inputsOf(id);
  for (const w of warnings) console.log(`  warning: ${w}`);
  if (problems.length > 0) {
    throw new Error(`mascot plan of ${id}:\n  ${problems.join('\n  ')}`);
  }
  writeJson(postPaths(id).mascot, plan);
  return plan;
}

/** Length of the rendered reel, as the Reel composition counts it (30 fps). */
export function reelMs(t: ReelTimeline): number {
  const f = (ms: number) => Math.round((ms / 1000) * 30);
  const frames = Math.max(
    f(t.durationMs) + 12,
    t.outro ? f(t.outro.startMs + t.outro.durationMs) : 0,
  );
  return Math.round((frames * 1000) / 30);
}

/**
 * Plans the sound of a post (D-034): effects from the mascot plan, transitions and closing,
 * and the music loop. Writes sound.json; the render mixes it.
 */
export function soundPost(id: string): SoundPlan {
  const p = postPaths(id);
  if (!existsSync(p.mascot))
    throw new Error(`No mascot plan yet: run \`pnpm pipeline mascot ${id}\``);
  const mascot = MascotPlan.parse(readJson(p.mascot));
  const timeline = timelineOf(id, '', mascot);
  // Effects and music are set against this reel's voice: every Gemini take has its own level.
  const voiceLufs = analyze(p.voice).lufs;
  const plan = {
    inputs: soundInputsOf(id),
    voiceLufs,
    ...planSound(timeline, reelMs(timeline), voiceLufs),
  };
  writeJson(p.sound, plan);
  return plan;
}

/**
 * Lip sync of a post (Rhubarb Lip Sync, phonetic recognizer) on voice.wav, closed in the
 * pauses of words.json. Writes mouth.json in voice time; render applies the stretches.
 */
export function lipsyncPost(id: string): MouthTrack {
  const p = postPaths(id);
  if (!existsSync(p.voice)) throw new Error(`No voice yet: run \`pnpm pipeline tts ${id}\``);
  const report = readJson(p.words) as AlignReport;
  const track = MouthTrack.parse({
    postId: id,
    inputs: mouthInputsOf(id),
    cues: closeInPauses(rhubarb(p.voice), report.pauses),
  });
  writeFileSync(p.mouth, JSON.stringify(track, null, 2) + '\n');
  return track;
}

/** Fingerprint of what words.json depends on: the raw voice and the script (D-038). */
export function wordsInputsOf(id: string): string {
  const paths = postPaths(id);
  return createHash('sha256')
    .update(readFileSync(paths.rawVoice))
    .update(readFileSync(paths.script))
    .digest('hex')
    .slice(0, 16);
}

export function mouthInputsOf(id: string): string {
  const paths = postPaths(id);
  return createHash('sha256')
    .update(readFileSync(paths.voice))
    .update(readFileSync(paths.words))
    .digest('hex')
    .slice(0, 16);
}

export function soundInputsOf(id: string): string {
  const paths = postPaths(id);
  return createHash('sha256')
    .update(readFileSync(paths.script))
    .update(readFileSync(paths.words))
    .update(readFileSync(paths.mascot))
    .digest('hex')
    .slice(0, 16);
}

/** Fingerprint of what a mascot plan depends on: the script and the word timings. */
export function inputsOf(id: string): string {
  const paths = postPaths(id);
  return createHash('sha256')
    .update(readFileSync(paths.script))
    .update(readFileSync(paths.words))
    .digest('hex')
    .slice(0, 16);
}

/**
 * Fingerprint of every file the reel is made from (post.json is not one: the caption is not in
 * the video). `render` records it, `pipeline ready` compares it (D-038).
 */
export function renderInputsOf(id: string): Record<string, string> {
  const p = postPaths(id);
  const files = {
    'voice.wav': p.voice,
    'words.json': p.words,
    'mouth.json': p.mouth,
    'mascot.json': p.mascot,
    'sound.json': p.sound,
    'script.json': p.script,
  };
  return Object.fromEntries(
    Object.entries(files).map(([name, file]) => [
      name,
      existsSync(file)
        ? createHash('sha256').update(readFileSync(file)).digest('hex').slice(0, 16)
        : 'missing',
    ]),
  );
}
