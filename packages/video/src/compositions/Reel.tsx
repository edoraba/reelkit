import {
  compactHeadline,
  cutoutPalette,
  formats,
  headlineReadAheadMs,
  sceneLayouts,
  transitionTiming,
  type CutoutPalette,
  type CutoutPaletteKey,
  type Interaction,
} from '@reelkit/brand';
import {
  holdsHighlight,
  type MascotPlan,
  type ReelTimeline,
  type TimelineBeat,
} from '@reelkit/schema';
import { Audio } from '@remotion/media';
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { fontsOf } from '../brand/fonts';
import { RevealText, type RevealWord } from '../components/RevealText';
import { PaletteBackdrop, type MotifReaction } from '../lab/cutouts/PaletteBoard';
import { CutoutStickerFilter } from '../lab/cutouts/paper';
import { DEFAULT_TYPE } from '../lab/cutouts/scenes';
import { PaperIn, type TransitionKind } from '../lab/cutouts/transitions';
import { InvoiceRoll, type TalkSpan } from '../mascot/InvoiceRoll';
import { poses, type PoseName } from '../mascot/poses';
import { mascotAt } from '../mascot/choreo';
import { KaraokeLine } from '../app-ui/Karaoke';
import { sceneCoverage, SceneLayer } from '../scenes/kit/SceneLayer';
import { MascotLayer } from './reel/MascotLayer';
import { Outro } from './reel/Outro';

/** Where a mascot-triggered transition comes from: its mouth, its scissors, its walk. */
function triggerGeometry(s: Scene, plan?: MascotPlan) {
  if (!plan || !s.trigger) return {};
  const x = mascotAt(plan, s.from, FPS).x;
  if (s.trigger === 'blow') return { origin: { x, y: 1280 } };
  if (s.trigger === 'scissors') return { lineFrom: { x: x + 150, y: 1400 } };
  // The sheet comes from the mascot's side and its edge follows the trailing hand.
  const planned = plan.transitions.find((t) => t.beat === s.beats[0]?.id)?.side;
  const side = planned ?? (x < 540 ? ('left' as const) : ('right' as const));
  const edgeAt = (lf: number) => {
    const mx = mascotAt(plan, s.from + lf, FPS).x;
    return side === 'left' ? mx - 150 : mx + 150;
  };
  return { side, edgeAt };
}

/**
 * A reel from its resolved timeline (`pnpm pipeline render <post>`), cut-paper direction
 * (D-020 to D-028): consecutive beats on the same palette share one paper scene; a palette
 * change is a paper transition started a few frames before the first word of the new scene.
 * The headline of each beat appears word by word just ahead of the voice (D-045), the key word
 * on a paper label. With a mascot plan (D-032) the scenes are drawn in two passes, back and front
 * motifs, and the mascot walks the lane between or above them, following the plan; without
 * one it stands in the middle and speaks only while the voice does.
 */
export type ReelProps = ReelTimeline;

export const reelDefaults: ReelProps = {
  postId: '2026-01-01-empty',
  kicker: '',
  audio: '',
  durationMs: 1000,
  beats: [],
  speech: [],
};

const FPS = formats.reel.fps;
const toFrame = (ms: number) => Math.round((ms / 1000) * FPS);

/** The voice plus a short tail, or the end of the closing when there is one (D-033). */
export const reelDuration = (p: ReelProps) =>
  Math.max(toFrame(p.durationMs) + 12, p.outro ? toFrame(p.outro.startMs + p.outro.durationMs) : 0);

const palette = (key: string): CutoutPalette => cutoutPalette(key as CutoutPaletteKey);

interface Scene {
  p: CutoutPalette;
  beats: TimelineBeat[];
  /** First frame of the scene sequence (transition start). */
  from: number;
  kind?: TransitionKind;
  /** Mascot gesture that starts the transition (D-032). */
  trigger?: 'scissors' | 'blow' | 'pull';
}

function scenesOf(beats: TimelineBeat[], plan?: MascotPlan): Scene[] {
  const scenes: Scene[] = [];
  for (const b of beats) {
    const last = scenes.at(-1);
    if (last && last.p.key === b.palette) last.beats.push(b);
    else {
      const planned = plan?.transitions.find((t) => t.beat === b.id);
      const kind: TransitionKind | undefined =
        scenes.length === 0
          ? undefined
          : planned
            ? planned.kind
            : scenes.length % 2 === 1
              ? 'bloom'
              : 'cut';
      const from = kind ? Math.max(0, toFrame(b.startMs) - transitionTiming[kind].lead) : 0;
      scenes.push({ p: palette(b.palette), beats: [b], from, kind, trigger: planned?.trigger });
    }
  }
  return scenes;
}

const mono = fontsOf('brand').mono;
/** Hook reveal (frames from the headline start): first word, then one word every few frames. */
const HOOK_FIRST = 3;
const HOOK_EVERY = 3;

const Headline: React.FC<{
  beat: TimelineBeat;
  p: CutoutPalette;
  from: number;
  pulseAt?: number;
  /** A scene covers the beat: smaller headline, the card under it (D-038). */
  compact?: boolean;
  /** The app window covers the beat: a karaoke line of the spoken words above it. */
  karaoke?: boolean;
  /** The first beat: all its words on screen by 1.5 s. */
  hook?: boolean;
}> = ({ beat, p, from, pulseAt, compact = false, karaoke = false, hook = false }) => {
  if (karaoke) {
    return (
      <KaraokeLine
        words={beat.units.map((u) => ({ text: u.text, at: toFrame(u.startMs) - from }))}
        p={p}
      />
    );
  }
  const words: RevealWord[] = beat.units.map((u, i) => ({
    text: u.text,
    // Every word comes a little before the voice says it, never before the headline's first
    // frame of text (3 frames in, D-045); the hook is all on screen by 1.5 s (D-038).
    at: Math.max(
      3,
      Math.min(
        toFrame(u.startMs - headlineReadAheadMs) - from,
        hook ? HOOK_FIRST + i * HOOK_EVERY : Infinity,
      ),
    ),
    highlight:
      beat.highlight && holdsHighlight(u.text, beat.highlight)
        ? {
            kind: p.highlight.kind,
            color: p.highlight.color,
            textColor: p.highlight.text,
            ...(pulseAt !== undefined ? { pulseAt: pulseAt - from } : {}),
          }
        : undefined,
  }));
  return (
    <RevealText
      words={words}
      font={DEFAULT_TYPE.font}
      fontSize={compact ? compactHeadline.size : DEFAULT_TYPE.size}
      lineHeight={compact ? compactHeadline.line / compactHeadline.size : undefined}
      tracking={DEFAULT_TYPE.tracking}
      color={p.text}
      style={{ top: 480, left: 96, right: 150 }}
    />
  );
};

const INTERACTIONS: readonly string[] = ['lean', 'tickle', 'hide', 'water'];

/** What the plan does to a scene: motif reactions and the office object it takes in hand. */
function sceneEffects(s: Scene, plan?: MascotPlan) {
  if (!plan) return { reactions: [] as MotifReaction[], hideObject: false };
  const ids = new Set(s.beats.map((b) => b.id));
  const gags = plan.gags.filter((g) => ids.has(g.beat));
  const layout = sceneLayouts[s.p.key as CutoutPaletteKey];
  const reactions: MotifReaction[] = gags
    .filter((g) => g.target && INTERACTIONS.includes(g.kind))
    .map((g) => ({
      motifId: g.target!,
      kind: g.kind as Interaction,
      frame: toFrame(g.fromMs) - s.from,
    }));
  const hideObject = gags.some((g) => g.source === 'script' && g.target === layout.object);
  return { reactions, hideObject };
}

export const Reel: React.FC<ReelProps> = (props) => {
  const { audio, beats, speech, kicker, postId, mascot: plan } = props;
  const frame = useCurrentFrame();
  const total = reelDuration(props);
  const scenes = scenesOf(beats, plan);
  // Palette of the scene being spoken now (switches at the first word of a scene).
  const current =
    [...scenes].reverse().find((s) => frame >= toFrame(s.beats[0]!.startMs) - 2) ?? scenes[0];
  const outroFrom = props.outro ? toFrame(props.outro.startMs) : undefined;
  // Scene cards leave before every paper transition and before the closing (D-038).
  const cuts = [
    ...scenes.slice(1).map((s) => s.from),
    ...(outroFrom !== undefined ? [outroFrom] : []),
  ];
  const op = props.outro ? palette(props.outro.palette) : undefined;
  const inOutro = outroFrom !== undefined && frame >= outroFrom + 4;
  const cp = inOutro && op ? op : (current?.p ?? palette('blu'));
  // Lip sync when the post has mouth.json; otherwise the mouth flaps inside the speech stretches.
  const talk: TalkSpan[] = props.mouth
    ? props.mouth
        .filter((c) => c.shape !== 'X')
        .map((c) => ({ from: toFrame(c.startMs), to: toFrame(c.endMs), shape: c.shape }))
    : speech.map((s) => ({ from: toFrame(s.startMs), to: toFrame(s.endMs) }));
  const altBeat = plan?.alternate && beats.find((b) => b.id === plan.alternate!.beat);
  const alt =
    plan?.alternate && altBeat
      ? { scene: plan.alternate.scene, from: toFrame(altBeat.startMs), to: toFrame(altBeat.endMs) }
      : undefined;

  // Beats covered by an explainer scene get the compact headline, those covered by the app
  // window a karaoke line (D-038).
  const covered = (app: boolean) =>
    new Set(
      sceneCoverage(beats)
        .filter(({ owner }) => (beats[owner]!.scene!.kind === 'app') === app)
        .flatMap(({ owner, last }) => beats.slice(owner, last + 1).map((b) => b.id)),
    );
  const compactBeats = covered(false);
  const karaokeBeats = covered(true);
  // Every headline lasts until the next beat starts, or until the next scene's transition.
  const headlines = beats.map((b, i) => {
    const next = beats[i + 1];
    const nextScene = scenes.find((s) => s.beats[0] === next);
    const from = toFrame(b.startMs) - 3;
    const to = next
      ? nextScene
        ? nextScene.from
        : toFrame(next.startMs) - 3
      : (outroFrom ?? total);
    const stamp = plan?.gags.find((g) => g.beat === b.id && g.kind === 'stamp');
    return {
      b,
      p: palette(b.palette),
      from,
      duration: Math.max(1, to - from),
      pulseAt: stamp ? toFrame(stamp.fromMs) : undefined,
    };
  });

  /** One pass of every scene: `back` (color, back motifs, object) or `front` (front motifs). */
  const pass = (layer: 'all' | 'back' | 'front') =>
    scenes.map((s, i) => {
      const next = scenes[i + 1];
      // The closing follows the last scene like one more scene change.
      const nextFrom = next ? next.from : outroFrom;
      const nextFrames = transitionTiming[next?.kind ?? 'bloom'].frames;
      const tail = nextFrom !== undefined ? nextFrom + nextFrames : total;
      // Front motifs leave at the next transition start: the incoming pass covers them.
      const until = layer === 'front' && nextFrom !== undefined ? nextFrom + (next ? 0 : 12) : tail;
      const prev = scenes[i - 1];
      const fx = sceneEffects(s, plan);
      const backdrop = (p: CutoutPalette, suffix: string, effects: typeof fx) => (
        <PaletteBackdrop
          p={p}
          idSuffix={suffix}
          layer={layer}
          hideObject={effects.hideObject}
          reactions={effects.reactions}
        />
      );
      return (
        <Sequence key={`${layer}${i}`} from={s.from} durationInFrames={Math.max(1, until - s.from)}>
          <PaperIn
            to={s.p}
            from={prev?.p}
            kind={s.kind}
            decor={layer !== 'front'}
            {...triggerGeometry(s, plan)}
            scene={backdrop(s.p, `r${i}`, fx)}
            prevScene={(sfx) =>
              prev ? backdrop(prev.p, `r${i - 1}${sfx}`, sceneEffects(prev, plan)) : null
            }
            prevOffset={prev ? s.from - prev.from : 0}
          />
        </Sequence>
      );
    });

  // Closing (D-033): a bloom into a dark palette, the logo card, tagline and site.
  const last = scenes.at(-1);
  const closing =
    outroFrom !== undefined && op && props.outro ? (
      <Sequence from={outroFrom} durationInFrames={Math.max(1, total - outroFrom)}>
        <PaperIn
          to={op}
          from={last?.p}
          kind="bloom"
          scene={
            <AbsoluteFill>
              <PaletteBackdrop p={op} idSuffix="outro" layer="back" hideObject />
              <Outro p={op} />
            </AbsoluteFill>
          }
        />
      </Sequence>
    ) : null;

  // Without a plan: the mascot of D-031, standing in the middle, pose per beat.
  const cues = [
    { at: 0, pose: 'neutral' as PoseName },
    ...beats.map((b) => ({
      at: toFrame(b.startMs),
      pose: (b.pose && b.pose in poses ? b.pose : 'neutral') as PoseName,
    })),
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: cp.bg }}>
      {audio && <Audio src={staticFile(audio)} />}
      {plan ? (
        <>
          {pass('back')}
          <MascotLayer plan={plan} talk={talk} p={cp} seed={postId} depth="behind" alt={alt} />
          {pass('front')}
          <SceneLayer
            beats={beats}
            palette={palette}
            toFrame={toFrame}
            year={Number(postId.slice(0, 4))}
            cuts={cuts}
            uploads={plan?.gags.filter((g) => g.kind === 'upload').map((g) => g.fromMs)}
          />
          {closing}
          <MascotLayer plan={plan} talk={talk} p={cp} seed={postId} depth="front" alt={alt} />
        </>
      ) : (
        <>
          {pass('all')}
          <SceneLayer
            beats={beats}
            palette={palette}
            toFrame={toFrame}
            year={Number(postId.slice(0, 4))}
            cuts={cuts}
          />
        </>
      )}
      {headlines.map(({ b, p, from, duration, pulseAt }) => (
        <Sequence key={b.id} from={from} durationInFrames={duration}>
          <Headline
            beat={b}
            p={p}
            from={from}
            pulseAt={pulseAt}
            compact={compactBeats.has(b.id)}
            karaoke={karaokeBeats.has(b.id)}
            hook={b === beats[0]}
          />
        </Sequence>
      ))}
      {!plan && closing}
      {kicker && !inOutro && (
        <div
          style={{
            position: 'absolute',
            // Under the office object, right above the headline.
            top: 418,
            left: 96,
            ...mono,
            fontSize: 30,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: cp.text,
            opacity: 0.85,
          }}
        >
          {kicker}
        </div>
      )}
      {!plan && (
        <InvoiceRoll
          width={420}
          cues={cues}
          talk={talk}
          gaze={{ x: 0, y: -0.5 }}
          seed={postId}
          pen={cp.pen}
          look={{ limbWidth: 12, roll: cp.roll, accent: cp.pill, rule: 'oklch(85% 0.04 264)' }}
          defs={<CutoutStickerFilter id="reelMascot" frame={frame} />}
          filter="url(#reelMascot)"
          style={{ position: 'absolute', left: 330, top: 1040 }}
        />
      )}
    </AbsoluteFill>
  );
};
