import {
  cutoutPalette,
  GLYPH_SAFETY,
  headlineWidth,
  LAYER_STEP,
  paper,
  refattura,
  wrapTitle,
  type CutoutPalette,
  type CutoutPaletteKey,
} from '@reelkit/brand';
import type { Scene } from '@reelkit/schema';
import { AbsoluteFill, Freeze, useCurrentFrame } from 'remotion';
import { CANVAS } from '../../app-ui/canvas';
import { Review } from '../../app-ui/screens/Review';
import { Xml } from '../../app-ui/screens/Xml';
import { LogoMark } from '../../brand/LogoMark';
import {
  bigColors,
  baselineFor,
  objectColors,
  stepOf,
  tagColors,
} from '../../compositions/carousel/kinds/shared';
import {
  Cut,
  Folio,
  FROZEN,
  Layered,
  Mascot,
  Sheet,
  Slide,
  Tag,
  Text,
  TitleLines,
  VerdictStamp,
} from '../../compositions/carousel/pieces';
import { SceneCard } from '../../scenes/kit/SceneLayer';
import { CalendarPage, Coins, Magnifier, RubberStamp } from '../cutouts/office';
import { Blob, StarBloom } from '../cutouts/motifs';
import content from './content.json';

/**
 * LinkedIn creative lab (2026-11-30): five templates for the posts of the Refattura LinkedIn page
 * (Il numero, La regola, Il caso, Il prodotto, La checklist), each drawn for the two audiences
 * (commercialisti; PMI and partite IVA), in the cut-paper system made calmer for LinkedIn: one
 * idea per image, more room, crisp text, motifs at the edges, the logo mark at the bottom.
 * 1080x1350 (4:5, the tallest image the LinkedIn feed shows). One still per frame, in the order
 * of content.json (a checklist sequence is one frame per image).
 *   pnpm render:linkedin  ->  packages/video/out/lab/linkedin/
 */
export const LINKEDIN_LAB = { width: 1080, height: 1350 } as const;

const W = LINKEDIN_LAB.width;
const H = LINKEDIN_LAB.height;
const X = 88;
const TW = W - 2 * X;

type Audience = 'commercialisti' | 'pmi';

interface SlideBase {
  palette: CutoutPaletteKey;
  title?: string;
  highlight?: string;
  body?: string;
}

interface Creative {
  id: string;
  template: 'numero' | 'regola' | 'caso' | 'prodotto' | 'checklist';
  audience: Audience;
  post: string;
  slides: Array<
    SlideBase & {
      lead?: string;
      big?: string;
      sub?: string;
      rows?: [string, string][];
      stamp?: { word: string; tone: 'ok' | 'no' };
      invoice?: Omit<Extract<Scene, { kind: 'invoice' }>, 'kind'>;
      note?: string;
      tone?: 'ok' | 'no';
      screen?: 'xml' | 'review';
      kind?: 'cover' | 'point' | 'cta' | 'card';
      n?: string;
      items?: string[];
    }
  >;
}

export const LINKEDIN_CREATIVES = content.creatives as Creative[];

/** Every image of the lab in render order: frame n is FRAMES[n]. */
export const LINKEDIN_FRAMES = LINKEDIN_CREATIVES.flatMap((c) =>
  c.slides.map((s, i) => ({ creative: c, slide: s, index: i })),
);

type Frame = (typeof LINKEDIN_FRAMES)[number];

const fit = (text: string, width: number, cap: number) =>
  Math.min(cap, Math.floor(width / (headlineWidth(text, 1) * GLYPH_SAFETY + 2 * LAYER_STEP)));

const titleBottom = (title: string, size: number, highlight?: string, top = 120) =>
  top + wrapTitle(title, size, TW, highlight).length * size * 1.02;

const ink = (p: CutoutPalette) => (p.tone === 'dark' ? paper.white : paper.blue);

/** Motifs at two corners only, so the text has the middle of the image. */
const Motifs: React.FC<{ p: CutoutPalette; id: string; flip?: boolean }> = ({ p, id, flip }) => {
  const [a, b, c] = p.motifs;
  return (
    <Cut id={`${id}m`} width={W} height={H}>
      <StarBloom
        f={FROZEN}
        x={flip ? 70 : W - 70}
        y={70}
        r={90}
        points={9}
        color={b ?? a!}
        seed={id}
      />
      <Blob f={FROZEN} x={flip ? W + 40 : -40} y={H - 40} r={130} color={c ?? a!} seed={id} />
    </Cut>
  );
};

/** The logo mark and the address, bottom left: the signature of every image. */
const Footer: React.FC<{ p: CutoutPalette }> = ({ p }) => (
  <>
    <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
      <LogoMark x={X + 18} y={H - 92} scale={0.46} ring={paper.sky} ink={ink(p)} />
    </svg>
    <Text x={X + 64} y={H - 112} size={30} font="mono" color={p.text}>
      refattura.it
    </Text>
  </>
);

const Title: React.FC<{ s: SlideBase; p: CutoutPalette; size: number; top?: number }> = ({
  s,
  p,
  size,
  top = 120,
}) => (
  <TitleLines
    lines={wrapTitle(s.title ?? '', size, TW, s.highlight)}
    highlight={s.highlight}
    p={p}
    size={size}
    x={X}
    y={top}
  />
);

const Numero: React.FC<{ f: Frame; p: CutoutPalette }> = ({ f, p }) => {
  const s = f.slide;
  const big = s.big ?? '';
  const size = fit(big, 860, 520);
  return (
    <>
      <Text x={X} y={130} width={TW} size={70} color={p.text}>
        {s.lead}
      </Text>
      <Layered
        id={`${f.creative.id}big`}
        text={big}
        x={W / 2}
        y={baselineFor(620, size)}
        size={size}
        colors={bigColors(p)}
        step={stepOf(size)}
        anchor="middle"
        rotate={-3}
      />
      <Text x={X} y={960} width={TW} size={44} font="grotesk" color={p.text} lineHeight={1.25}>
        {s.sub}
      </Text>
    </>
  );
};

const Regola: React.FC<{ f: Frame; p: CutoutPalette }> = ({ f, p }) => {
  const s = f.slide;
  const size = 88;
  const top = titleBottom(s.title ?? '', size, s.highlight) + 70;
  const colors = bigColors(p);
  return (
    <>
      <Title s={s} p={p} size={size} />
      {s.rows?.map(([code, text], i) => {
        const t = tagColors(p, i);
        return (
          <div key={code}>
            <Tag
              id={`${f.creative.id}tag${i}`}
              x={X}
              y={top + i * 150}
              w={190}
              h={92}
              color={t.color}
              ink={t.ink}
              tilt={i % 2 ? 2 : -2}
              text={code}
              size={50}
            />
            <Text
              x={X + 230}
              y={top + i * 150 + 12}
              width={TW - 230}
              size={40}
              font="grotesk"
              color={p.text}
              lineHeight={1.2}
            >
              {text}
            </Text>
          </div>
        );
      })}
      {s.body && (
        <Text
          x={X}
          y={top}
          width={TW - 40}
          size={46}
          font="grotesk"
          color={p.text}
          lineHeight={1.3}
        >
          {s.body}
        </Text>
      )}
      <Cut id={`${f.creative.id}obj`} width={W} height={H}>
        {s.rows ? (
          <Magnifier
            f={FROZEN}
            x={W - 300}
            y={H - 420}
            scale={1.5}
            start={0}
            {...objectColors(p)}
            a={colors[0]!}
            b={colors.at(-1)!}
          />
        ) : (
          <RubberStamp
            f={FROZEN}
            x={W - 300}
            y={H - 360}
            scale={1.25}
            start={0}
            {...objectColors(p)}
            a={colors[0]!}
            b={colors.at(-1)!}
          />
        )}
      </Cut>
      {s.stamp && (
        <VerdictStamp
          id={`${f.creative.id}stamp`}
          x={X + 140}
          y={H - 300}
          word={s.stamp.word}
          tone={s.stamp.tone}
          size={120}
          paperBehind
        />
      )}
    </>
  );
};

/** The foreign invoice as the reels draw it, the VAT line circled in stamp ink, a note on paper. */
const Caso: React.FC<{ f: Frame; p: CutoutPalette }> = ({ f, p }) => {
  const s = f.slide;
  const size = 84;
  const top = titleBottom(s.title ?? '', size, s.highlight) + 80;
  const box = { x: (W - 800) / 2, y: top, w: 800, h: 430 };
  const color = s.tone === 'no' ? refattura.stampRed : refattura.stampGreen;
  const scene = { kind: 'invoice', ...s.invoice } as Extract<Scene, { kind: 'invoice' }>;
  const vatY = top + 340;
  return (
    <>
      <Title s={s} p={p} size={size} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: 'scale(1.18) rotate(-2deg)',
          transformOrigin: `${W / 2}px ${top}px`,
        }}
      >
        <SceneCard
          scene={scene}
          box={box}
          p={p}
          duration={10_000}
          rollFrames={45}
          year={2026}
          at={40}
        />
      </div>
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
        <path
          d={`M ${W / 2 + 40} ${vatY - 58} C ${W - 40} ${vatY - 70}, ${W - 30} ${vatY + 60}, ${W / 2 + 60} ${vatY + 58} C ${W / 2 - 160} ${vatY + 56}, ${W / 2 - 170} ${vatY - 40}, ${W / 2 + 60} ${vatY - 64}`}
          fill="none"
          stroke={color}
          strokeWidth={9}
          strokeLinecap="round"
        />
        <path
          d={`M ${W - 300} ${vatY + 190} C ${W - 260} ${vatY + 140}, ${W - 250} ${vatY + 110}, ${W - 230} ${vatY + 70}`}
          fill="none"
          stroke={color}
          strokeWidth={8}
          strokeLinecap="round"
        />
      </svg>
      <Sheet
        id={`${f.creative.id}note`}
        x={X + 20}
        y={vatY + 180}
        w={640}
        h={150}
        tilt={-2}
        color={paper.white}
      >
        <Text x={30} y={26} width={580} size={38} color={refattura.graphite} lineHeight={1.15}>
          {s.note}
        </Text>
      </Sheet>
    </>
  );
};

/** One state of the Refattura app on its paper sheet, under the title. */
const Prodotto: React.FC<{ f: Frame; p: CutoutPalette }> = ({ f, p }) => {
  const s = f.slide;
  const size = 84;
  const top = titleBottom(s.title ?? '', size, s.highlight) + 60;
  const w = 904;
  const k = w / CANVAS.w;
  const h = CANVAS.h * k;
  return (
    <>
      <Title s={s} p={p} size={size} />
      <Sheet id={`${f.creative.id}app`} x={X} y={top} w={w} h={h} tilt={-1.5} radius={20}>
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 16 }}>
          <div
            style={{
              width: CANVAS.w,
              height: CANVAS.h,
              transform: `scale(${k})`,
              transformOrigin: '0 0',
            }}
          >
            {s.screen === 'xml' ? <Xml local={200} /> : <Review local={10} />}
          </div>
        </div>
      </Sheet>
      <Text
        x={X}
        y={top + h + 50}
        width={TW}
        size={40}
        font="grotesk"
        color={p.text}
        lineHeight={1.25}
      >
        {s.sub}
      </Text>
    </>
  );
};

const Checklist: React.FC<{ f: Frame; p: CutoutPalette }> = ({ f, p }) => {
  const s = f.slide;
  const total = f.creative.slides.length;
  const folio = total > 1 && <Folio n={f.index + 1} total={total} color={p.text} />;
  const colors = bigColors(p);
  const objectProps = {
    f: FROZEN,
    x: W - 300,
    y: H - 400,
    scale: 1.5,
    start: 0,
    ...objectColors(p),
    a: colors[0]!,
    b: colors.at(-1)!,
  };
  if (s.kind === 'cover') {
    const size = fit(s.big ?? '', 600, 640);
    return (
      <>
        <Title s={s} p={p} size={96} top={140} />
        <Layered
          id={`${f.creative.id}big${f.index}`}
          text={s.big ?? ''}
          x={W / 2}
          y={baselineFor(820, size)}
          size={size}
          colors={bigColors(p)}
          step={stepOf(size)}
          anchor="middle"
          rotate={-4}
        />
        {folio}
      </>
    );
  }
  if (s.kind === 'point') {
    const size = 92;
    const t = tagColors(p, 0);
    return (
      <>
        <Tag
          id={`${f.creative.id}n${f.index}`}
          x={X}
          y={150}
          w={150}
          h={150}
          color={t.color}
          ink={t.ink}
          tilt={-4}
          text={s.n ?? ''}
          size={110}
        />
        <Title s={s} p={p} size={size} top={360} />
        <Text
          x={X}
          y={titleBottom(s.title ?? '', size, s.highlight, 360) + 60}
          width={TW}
          size={46}
          font="grotesk"
          color={p.text}
          lineHeight={1.3}
        >
          {s.body}
        </Text>
        {/* One office object per check, as the carousels' points: something to look at. */}
        <Cut id={`${f.creative.id}obj${f.index}`} width={W} height={H}>
          {s.n === '1' ? (
            <Coins {...objectProps} />
          ) : s.n === '2' ? (
            <Magnifier {...objectProps} />
          ) : (
            // The page flips from the 14th with the frame: at 50 it shows the 15th, the deadline.
            <CalendarPage {...objectProps} f={50} />
          )}
        </Cut>
        {folio}
      </>
    );
  }
  if (s.kind === 'cta') {
    return (
      <>
        <Title s={s} p={p} size={104} top={300} />
        <Text
          x={X}
          y={titleBottom(s.title ?? '', 104, s.highlight, 300) + 60}
          width={TW}
          size={46}
          font="grotesk"
          color={p.text}
          lineHeight={1.3}
        >
          {s.body}
        </Text>
        <Mascot
          id={`${f.creative.id}mascot`}
          x={W - 280}
          feet={H - 70}
          width={360}
          pose="wave"
          p={p}
          eyes="happy"
        />
        {folio}
      </>
    );
  }
  const size = 88;
  const top = titleBottom(s.title ?? '', size, s.highlight) + 80;
  return (
    <>
      <Title s={s} p={p} size={size} />
      {s.items?.map((item, i) => (
        <div key={item}>
          <Sheet id={`${f.creative.id}box${i}`} x={X} y={top + i * 170} w={84} h={84} radius={12} />
          <Text
            x={X + 130}
            y={top + i * 170 + 14}
            width={TW - 130}
            size={46}
            font="grotesk"
            color={p.text}
          >
            {item}
          </Text>
        </div>
      ))}
    </>
  );
};

export const LinkedInLab: React.FC = () => {
  const frame = useCurrentFrame();
  const f = LINKEDIN_FRAMES[Math.min(frame, LINKEDIN_FRAMES.length - 1)]!;
  const p = cutoutPalette(f.slide.palette);
  const id = `li${frame}`;
  const body = (() => {
    switch (f.creative.template) {
      case 'numero':
        return <Numero f={f} p={p} />;
      case 'regola':
        return <Regola f={f} p={p} />;
      case 'caso':
        return <Caso f={f} p={p} />;
      case 'prodotto':
        return <Prodotto f={f} p={p} />;
      default:
        return <Checklist f={f} p={p} />;
    }
  })();
  return (
    <AbsoluteFill>
      <Freeze frame={FROZEN}>
        <Slide bg={p.bg} id={id} width={W} height={H}>
          <Motifs p={p} id={id} flip={frame % 2 === 1} />
          {body}
          <Footer p={p} />
        </Slide>
      </Freeze>
    </AbsoluteFill>
  );
};
