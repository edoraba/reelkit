import { existsSync, readFileSync } from 'node:fs';
import {
  cardBoxFor,
  compactHeadline,
  compactLines,
  safeZone,
  transitionTiming,
} from '@reelkit/brand';
import {
  MascotPlan,
  MouthTrack,
  sceneSpans,
  type Scene,
  SUPPLIER_GUIDES,
  UNCOVERED_SUPPLIERS,
  wordsOf,
  type ReelTimeline,
} from '@reelkit/schema';
import type { AlignReport } from '../align/align';
import { mergePauses } from '../audio/pauses';
import { HEADLINE_HOLD_MS } from '../audio/tighten';
import {
  inputsOf,
  loadPost,
  mouthInputsOf,
  postPaths,
  renderInputsOf,
  soundInputsOf,
  timelineOf,
  wordsInputsOf,
} from '../post/post';
import type { WhisperModelName } from '../tools/registry';
import { heardShare, measureLoudness } from './render';
import { STYLE_ERRORS, styleHits, type StyleBlock } from './style';

/**
 * Self-review of a post (D-038): every rule a machine can measure, as errors (the post cannot
 * become ready-for-review) and warnings (Edoardo reads them). Taste stays with Edoardo.
 */
export interface Finding {
  level: 'error' | 'warning';
  code: string;
  message: string;
  beat?: string;
}

/** Values of the retention design (spec, Global Constraints of the plan). */
export const RULES = {
  minVoiceMs: 25_000,
  maxVoiceMs: 45_000,
  minWordsPerSecond: 3.4,
  maxFirstWordMs: 300,
  maxHookWords: 12,
  maxPauseMs: 300,
  maxStaticMs: 3000,
  maxSceneWords: 9,
  maxSourceAgeDays: 120,
  maxCaptionFirstLine: 125,
  /** D-041: the headline complete on screen after its last word, and how fast it is to read. */
  minHeadlineHoldMs: HEADLINE_HOLD_MS,
  maxHeadlineCps: 20,
  maxHeadlineChars: 45,
  /** The breath at the end of a beat may be longer than an inner pause, up to this. */
  maxBreathMs: 1500,
  targetLufs: -14,
  lufsTolerance: 1,
  maxTruePeak: -1,
  minHeardShare: 0.9,
} as const;

const EM_DASH = String.fromCharCode(0x2014);
/** Top of the mascot's roll at rest (D-032 geometry). */
const MASCOT_TOP = 1172;

/** Times (final, ms) when something new happens on screen besides the headline. */
export function visualEvents(plan: MascotPlan | undefined, timeline: ReelTimeline): number[] {
  const events: number[] = [];
  timeline.beats.forEach((b, i) => {
    if (i > 0 && b.palette !== timeline.beats[i - 1]!.palette) events.push(b.startMs);
  });
  for (const g of plan?.gags ?? []) if (g.source === 'script') events.push(g.fromMs);
  // Explainer scenes entering, and every state of the product scene (D-038).
  for (const b of timeline.beats) if (b.scene) events.push(b.scene.atMs);
  return events.sort((a, b) => a - b);
}

const FPS = 30;
const toFrame = (ms: number) => Math.round((ms / 1000) * FPS);

/**
 * When every headline is on screen, as the Reel composition draws it (Reel.tsx: `scenesOf` and
 * `headlines`): from 3 frames before its first word to 3 frames before the next beat, or to
 * the start of the next paper transition, or to the closing. `holdMs` is how long it stays
 * complete after its last word appears (the hook's words lead the voice).
 */
export function headlineTimes(
  t: ReelTimeline,
  plan: MascotPlan | undefined,
): Array<{ id: string; shownMs: number; holdMs: number; text: string; app: boolean }> {
  const sceneFrom = new Map<string, number>();
  let scenes = 0;
  t.beats.forEach((b, i) => {
    if (i > 0 && b.palette === t.beats[i - 1]!.palette) return;
    if (scenes > 0) {
      const planned = plan?.transitions.find((x) => x.beat === b.id);
      const kind = planned ? planned.kind : scenes % 2 === 1 ? 'bloom' : 'cut';
      sceneFrom.set(b.id, Math.max(0, toFrame(b.startMs) - transitionTiming[kind].lead));
    }
    scenes++;
  });
  const outro = t.outro ? toFrame(t.outro.startMs) : toFrame(t.durationMs);
  return t.beats.map((b, i) => {
    const next = t.beats[i + 1];
    const from = toFrame(b.startMs) - 3;
    const to = next ? (sceneFrom.get(next.id) ?? toFrame(next.startMs) - 3) : outro;
    const n = b.units.length;
    const lastAt = toFrame(b.units[n - 1]!.startMs);
    const shownLast = i === 0 ? Math.min(lastAt, from + 3 + 3 * (n - 1)) : lastAt;
    return {
      id: b.id,
      shownMs: ((to - from) * 1000) / FPS,
      holdMs: ((to - shownLast) * 1000) / FPS,
      text: b.units.map((u) => u.text).join(' '),
      app: b.scene?.kind === 'app',
    };
  });
}

/** The published text of a scene card (Italian copy on screen, D-038). */
function cardTexts(scene: Scene | undefined): string[] {
  if (!scene) return [];
  switch (scene.kind) {
    case 'notification':
      return [scene.sender, ...scene.lines];
    case 'choice':
      return [scene.a, scene.b];
    case 'strike':
      return [scene.wrong, scene.right];
    case 'counter':
      return scene.label ? [scene.label] : [];
    case 'calendar':
      return [scene.label];
    case 'invoice':
      return [scene.supplier];
    default:
      return [];
  }
}
const readJson = <T>(file: string): T | undefined =>
  existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as T) : undefined;

const days = (from: string, to: string) =>
  (new Date(to).getTime() - new Date(from).getTime()) / 86_400_000;

export async function checkPost(id: string): Promise<Finding[]> {
  const out: Finding[] = [];
  const error = (code: string, message: string, beat?: string) =>
    out.push({ level: 'error', code, message, ...(beat ? { beat } : {}) });
  const warn = (code: string, message: string, beat?: string) =>
    out.push({ level: 'warning', code, message, ...(beat ? { beat } : {}) });

  const p = postPaths(id);
  const { post, script } = loadPost(id);
  const beats = script.beats;
  const last = beats.at(-1)!;

  // ------------------------------------------------------------------------- text
  for (const file of [p.post, p.script]) {
    if (readFileSync(file, 'utf8').includes(EM_DASH)) {
      error('em-dash', `${file.split(/[\\/]/).pop()} contains the em dash`);
    }
  }
  const blocks: StyleBlock[] = [
    ...beats.map((b, i) => ({
      where: `beat ${b.id}`,
      text: b.say,
      // The A or B question near the end and the CTA are reel shapes, not tics.
      allow: [
        ...(i >= beats.length - 3 ? (['question'] as const) : []),
        ...(b === last ? (['punch'] as const) : []),
      ],
    })),
    ...post.caption.split(/\n\s*\n/).map((text, i) => ({ where: `caption ${i + 1}`, text })),
    { where: 'title', text: post.title },
    // Card text is published too (D-038). A supplier name on an invoice ("Figma, Inc.") is not a
    // verdict closer, however short.
    ...beats.flatMap((b) =>
      cardTexts(b.scene).map((text) => ({
        where: `card ${b.id}`,
        text,
        ...(b.scene?.kind === 'invoice' ? { allow: ['punch' as const] } : {}),
      })),
    ),
  ];
  for (const h of styleHits(blocks)) {
    const msg = `${h.where}: "${h.text}"`;
    const beat = h.where.startsWith('beat ') ? h.where.slice(5) : undefined;
    if (STYLE_ERRORS.includes(h.rule)) error(`style-${h.rule}`, msg, beat);
    else warn(`style-${h.rule}`, msg, beat);
  }
  const hookWords = wordsOf(beats[0]!.say).length;
  if (hookWords > RULES.maxHookWords) {
    error(
      'hook-words',
      `the hook has ${hookWords} words, at most ${RULES.maxHookWords}`,
      beats[0]!.id,
    );
  }
  if (!last.say.toLowerCase().includes('refattura.it')) {
    error('cta', 'the last beat must send to "refattura.it"', last.id);
  }
  const scenes = beats.filter((b) => b.scene);
  if (post.goal === 'signup' && !scenes.some((b) => b.scene?.kind === 'app')) {
    error('signup-no-app', 'a signup reel needs the product scene (`scene.kind: "app"`)');
  }
  // App beats show a karaoke line, not the compact headline: no limit there.
  for (const b of scenes.filter((x) => x.scene?.kind !== 'app')) {
    const n = wordsOf(b.say).length;
    if (n > RULES.maxSceneWords) {
      warn(
        'scene-words',
        `${n} words in a beat with a scene, keep 4 to ${RULES.maxSceneWords}`,
        b.id,
      );
    }
  }
  const firstLine = post.caption.split('\n')[0] ?? '';
  if (firstLine.length > RULES.maxCaptionFirstLine) {
    warn(
      'caption-first-line',
      `the caption's first line has ${firstLine.length} characters, at most ${RULES.maxCaptionFirstLine}`,
    );
  }
  if (!post.caption.trim().endsWith('?'))
    warn('caption-question', 'the caption does not end with a question');

  // Suppliers: only those Refattura's guides say need an autofattura.
  const copy = [
    ...beats.map((b) => b.say),
    ...beats.flatMap((b) => cardTexts(b.scene)),
    post.caption,
    post.title,
  ].join('\n');
  const named = (name: string) =>
    new RegExp(
      `(?<![\\p{L}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}])`,
      'iu',
    ).test(copy);
  for (const s of SUPPLIER_GUIDES.suppliers) {
    const said = [s.name, ...s.aliases].find(named);
    if (!said || s.treatment === 'reverse-charge') continue;
    warn(
      'supplier',
      s.treatment === 'dipende'
        ? `"${said}": Refattura's guide says it depends on the invoicing entity`
        : `"${said}": invoices with Italian VAT, no autofattura (Refattura's guide)`,
    );
  }
  for (const name of UNCOVERED_SUPPLIERS.filter(named)) {
    warn(
      'supplier',
      `"${name}": not covered by Refattura's supplier guides, check who invoices it`,
    );
  }

  // Scene cards: inside the safe zone, above the mascot, with room under the headline.
  for (const { owner, last: end } of sceneSpans(beats)) {
    const scene = beats[owner]!.scene!;
    const covered = beats.slice(owner, end + 1);
    const box = cardBoxFor(
      scene.kind,
      covered.map((b) => b.say),
    );
    const id = beats[owner]!.id;
    // The compact headline has room for 3 lines; a fourth would run into the card.
    if (scene.kind !== 'app') {
      for (const b of covered) {
        const lines = compactLines(b.say);
        if (lines > compactHeadline.maxLines) {
          error(
            'headline-lines',
            `${lines} lines of compact headline over the ${scene.kind} card, at most ${compactHeadline.maxLines}: shorten the text`,
            b.id,
          );
        }
      }
    }
    const minH = scene.kind === 'counter' || scene.kind === 'stamp' ? 200 : 260;
    if (box.h < minH) {
      error(
        'scene-box',
        `the ${scene.kind} card gets ${box.h} px under the headline, at least ${minH}: shorten the text`,
        id,
      );
    }
    const out =
      box.x < safeZone.left ||
      box.x + box.w > 1080 - safeZone.right ||
      box.y < safeZone.top ||
      box.y + box.h > 1920 - safeZone.bottom;
    if (out) error('scene-box', `the ${scene.kind} card leaves the safe zone`, id);
    if (box.y + box.h > MASCOT_TOP) {
      error(
        'scene-box',
        `the ${scene.kind} card reaches the mascot (bottom ${box.y + box.h}, mascot top ${MASCOT_TOP})`,
        id,
      );
    }
  }
  // Sources behind the regulatory statements.
  if (post.sources.length === 0) error('sources', 'no official source in post.json');
  for (const s of post.sources) {
    const age = days(s.checked, post.date);
    if (age > RULES.maxSourceAgeDays) {
      error(
        'sources',
        `"${s.title}" checked ${Math.round(age)} days before publication, at most ${RULES.maxSourceAgeDays}`,
      );
    }
  }

  // --------------------------------------------------------------- files and timing
  const words = readJson<AlignReport>(p.words);
  if (!words) {
    error('stale-words', 'no words.json: run `pipeline align`');
    return out;
  }
  if (!existsSync(p.rawVoice) || words.inputs !== wordsInputsOf(id)) {
    error(
      'stale-words',
      'words.json was made from another voice.raw.wav or script.json: run `pipeline align`',
    );
    // Timings of another script: the checks below would measure the wrong beats (or find none).
    return out;
  }
  const plan = existsSync(p.mascot) ? MascotPlan.parse(readJson(p.mascot)) : undefined;
  if (!plan) error('stale-mascot', 'no mascot.json: run `pipeline mascot`');
  else if (plan.inputs !== inputsOf(id))
    error('stale-mascot', 'mascot.json is older than script or words: run `pipeline mascot`');
  const mouth = existsSync(p.mouth) ? MouthTrack.parse(readJson(p.mouth)) : undefined;
  if (!mouth) error('stale-mouth', 'no mouth.json: run `pipeline lipsync`');
  else if (mouth.inputs !== mouthInputsOf(id))
    error('stale-mouth', 'mouth.json is older than the voice: run `pipeline lipsync`');
  const sound = readJson<{ inputs: string }>(p.sound);
  if (!sound) error('stale-sound', 'no sound.json: run `pipeline sound`');
  else if (plan && sound.inputs !== soundInputsOf(id))
    error(
      'stale-sound',
      'sound.json is older than script, words or mascot plan: run `pipeline sound`',
    );

  const w = words.words;
  if (w.length === 0) return out;
  const stretched = (plan?.stretch ?? []).reduce((s, x) => s + x.addMs, 0);
  const voiceMs = w.at(-1)!.endMs + stretched;
  if (voiceMs < RULES.minVoiceMs || voiceMs > RULES.maxVoiceMs) {
    error(
      'voice-length',
      `voice ${(voiceMs / 1000).toFixed(1)} s, keep ${RULES.minVoiceMs / 1000} to ${RULES.maxVoiceMs / 1000} s`,
    );
  }
  // A pause broken by a click is one pause, as the tightening sees it. The pause after the last
  // word of a beat is its breath (D-041): longer on purpose, and not counted in the pace.
  const beatEnds = beats
    .slice(0, -1)
    .map((b) => words.screen.filter((u) => u.beat === b.id).at(-1)?.endMs)
    .filter((x): x is number => x !== undefined);
  const inner = mergePauses(words.pauses).filter(
    (q) => q.startMs > w[0]!.startMs && q.endMs < w.at(-1)!.endMs,
  );
  const isBreath = (q: { startMs: number }) => beatEnds.some((e) => Math.abs(q.startMs - e) <= 80);
  const breathMs = inner.filter(isBreath).reduce((s, q) => s + q.endMs - q.startMs, 0);
  const rate = w.length / ((w.at(-1)!.endMs - w[0]!.startMs - breathMs) / 1000);
  if (rate < RULES.minWordsPerSecond) {
    error(
      'pace',
      `${rate.toFixed(2)} words per second inside the beats, at least ${RULES.minWordsPerSecond}`,
    );
  }
  if (w[0]!.startMs > RULES.maxFirstWordMs) {
    error('first-word', `first word at ${w[0]!.startMs} ms, at most ${RULES.maxFirstWordMs}`);
  }
  for (const q of inner) {
    const len = q.endMs - q.startMs;
    const max = isBreath(q) ? RULES.maxBreathMs : RULES.maxPauseMs;
    if (len > max) {
      error(
        'long-pause',
        `${isBreath(q) ? 'breath' : 'pause'} of ${len} ms at ${(q.startMs / 1000).toFixed(2)} s, at most ${max}`,
      );
    }
  }
  // Something new on screen at least every 3 s of voice (the planned stretches count as voice).
  if (plan) {
    const timeline = timelineOf(id, '', plan);
    // Time to read every headline (D-041). The app beats show a karaoke line instead.
    for (const h of headlineTimes(timeline, plan).filter((x) => !x.app)) {
      if (h.holdMs < RULES.minHeadlineHoldMs) {
        error(
          'headline-hold',
          `complete for ${Math.round(h.holdMs)} ms before it changes, at least ${RULES.minHeadlineHoldMs}`,
          h.id,
        );
      }
      const cps = h.text.length / (h.shownMs / 1000);
      if (cps > RULES.maxHeadlineCps) {
        warn(
          'headline-fast',
          `${cps.toFixed(1)} characters per second to read, at most ${RULES.maxHeadlineCps}`,
          h.id,
        );
      }
      if (h.text.length > RULES.maxHeadlineChars) {
        warn(
          'headline-long',
          `${h.text.length} characters on screen, keep it within ${RULES.maxHeadlineChars}`,
          h.id,
        );
      }
    }
    const from = timeline.beats[0]!.startMs;
    const to = timeline.outro ? timeline.outro.startMs : timeline.durationMs;
    const marks = [from, ...visualEvents(plan, timeline).filter((t) => t > from && t < to), to];
    // Voice time: the breath at the end of a beat (beyond an ordinary 180 ms pause) is spent
    // reading the complete headline, so it does not count (D-041).
    const breaths = timeline.beats.slice(0, -1).map((b, k) => ({
      from: b.units.at(-1)!.endMs + 180,
      to: timeline.beats[k + 1]!.startMs,
    }));
    const voiceBetween = (a: number, z: number) =>
      z - a - breaths.reduce((s, r) => s + Math.max(0, Math.min(z, r.to) - Math.max(a, r.from)), 0);
    for (let i = 1; i < marks.length; i++) {
      const gap = voiceBetween(marks[i - 1]!, marks[i]!);
      if (gap > RULES.maxStaticMs) {
        const beat = [...timeline.beats].reverse().find((b) => b.startMs <= marks[i - 1]!)?.id;
        error(
          'static-stretch',
          `${(gap / 1000).toFixed(1)} s without a visual event from ${(marks[i - 1]! / 1000).toFixed(1)} s`,
          beat,
        );
      }
    }
  }

  // What the viewer hears, on a render newer than its inputs (D-038).
  const stale = staleRender(id);
  if (stale !== null) {
    warn(
      'render-stale',
      stale === 'reel.mp4'
        ? 'no full render on record: loudness and the return transcription were not measured, run `pipeline render`'
        : `${stale} changed since the full render: loudness and the return transcription were not measured, run \`pipeline render\``,
    );
  } else {
    const { lufs, truePeak } = measureLoudness(p.reel);
    if (Math.abs(lufs - RULES.targetLufs) > RULES.lufsTolerance || truePeak > RULES.maxTruePeak) {
      error(
        'loudness',
        `reel at ${lufs} LUFS, true peak ${truePeak} dBTP: keep ${RULES.targetLufs} ±${RULES.lufsTolerance} LUFS and at most ${RULES.maxTruePeak} dBTP`,
      );
    }
    const model = (process.env.WHISPER_MODEL ?? 'medium') as WhisperModelName;
    const share = await heardShare(
      p.reel,
      w.map((x) => x.word),
      model,
    );
    if (share < RULES.minHeardShare) {
      error(
        'transcription',
        `whisper hears ${(share * 100).toFixed(0)}% of the spoken words in the mix, at least ${RULES.minHeardShare * 100}%`,
      );
    }
  }
  return out;
}

/**
 * The first render input that changed since the render (or "reel.mp4" when there is no render
 * or no record of it), else null. Compared by content fingerprints written by `render` in
 * out/render.json, not by file times: a clone, a checkout or Git LFS set arbitrary times.
 */
export function staleRender(id: string): string | null {
  const p = postPaths(id);
  if (!existsSync(p.reel)) return 'reel.mp4';
  const recorded = readJson<{ inputs: Record<string, string> }>(p.renderRecord);
  if (!recorded) return 'reel.mp4';
  const now = renderInputsOf(id);
  const changed = Object.keys(now).find((file) => now[file] !== recorded.inputs[file]);
  return changed ?? null;
}
