import { headlineFamily, paper, refattura, type CutoutPalette } from '@reelkit/brand';
import type { Eyes, PropKind } from '@reelkit/schema';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { fontsOf } from '../../brand/fonts';
import { hasDescender, Highlight } from '../../highlights/Highlight';
import { InvoiceRoll } from '../../mascot/InvoiceRoll';
import type { PoseName } from '../../mascot/poses';
import { BoilFilter, CutoutStickerFilter } from '../cutouts/paper';
import { Grain } from '../moodboards/kit';
import type { InvoiceData } from './content';

/**
 * Shared pieces of the carousel lab: still slides at 1080x1350 in the cut-paper system of the
 * reels. Every slide is rendered inside <Freeze> at FROZEN, so the motifs are fully grown and
 * the paper edges are cut once.
 */
export const W = 1080;
export const H = 1350;
export const FROZEN = 150;

const fonts = fontsOf('brand');
export const mono: React.CSSProperties = { ...fonts.mono };
export const grotesk: React.CSSProperties = { ...fonts.display };
export const head: React.CSSProperties = { fontFamily: headlineFamily, fontWeight: 800 };

/** A slide of one paper color, with the gouache grain under its content. */
export const Slide: React.FC<{
  bg: string;
  id: string;
  grain?: number;
  children: React.ReactNode;
}> = ({ bg, id, grain = 0.16, children }) => (
  <AbsoluteFill style={{ backgroundColor: bg, overflow: 'hidden' }}>
    <Grain id={`${id}grain`} opacity={grain} width={W} height={H} />
    {children}
  </AbsoluteFill>
);

/** SVG layer whose shapes get the boiling scissor-cut edge and the grain of cut paper. */
export const Cut: React.FC<{
  id: string;
  width?: number;
  height?: number;
  scale?: number;
  freq?: number;
  children: React.ReactNode;
}> = ({ id, width = W, height = H, scale = 7, freq, children }) => {
  const frame = useCurrentFrame();
  return (
    <svg
      width={width}
      height={height}
      style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}
    >
      <defs>
        <BoilFilter id={id} frame={frame} scale={scale} freq={freq} />
      </defs>
      <g filter={`url(#${id})`}>{children}</g>
    </svg>
  );
};

/** A paper sheet with the white sticker border and a boiling edge; its content stays crisp. */
export const Sheet: React.FC<{
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tilt?: number;
  color?: string;
  radius?: number;
  border?: number;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}> = ({
  id,
  x,
  y,
  w,
  h,
  tilt = 0,
  color = paper.white,
  radius = 18,
  border = 8,
  style,
  children,
}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        transform: `rotate(${tilt}deg)`,
        ...style,
      }}
    >
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <defs>
          <CutoutStickerFilter id={id} frame={frame} border={border} />
        </defs>
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: color,
          borderRadius: radius,
          filter: `url(#${id})`,
        }}
      />
      <div style={{ position: 'absolute', inset: 0 }}>{children}</div>
    </div>
  );
};

/** The foreign invoice as the viewer receives it, as in the reels (scene kit `invoice`). */
export const InvoiceCard: React.FC<{
  id: string;
  x: number;
  y: number;
  data: InvoiceData;
  w?: number;
  tilt?: number;
  /** Mark the VAT row (amber band), as the reels do. */
  markVat?: boolean;
  children?: React.ReactNode;
}> = ({ id, x, y, data, w = 640, tilt = 0, markVat = true, children }) => {
  const k = w / 640;
  const row = (label: string, value: string, marked = false) => (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        padding: `${6 * k}px ${12 * k}px`,
        borderRadius: 8 * k,
        background: marked
          ? `color-mix(in oklch, ${refattura.stampAmber} 26%, transparent)`
          : 'transparent',
      }}
    >
      <span style={{ ...mono, fontSize: 27 * k, color: refattura.pencil }}>{label}</span>
      <span style={{ ...mono, fontSize: 33 * k, color: refattura.graphite }}>{value}</span>
    </div>
  );
  return (
    <Sheet id={id} x={x} y={y} w={w} h={300 * k} tilt={tilt}>
      <div
        style={{
          position: 'absolute',
          left: 30 * k,
          right: 30 * k,
          top: 24 * k,
          display: 'flex',
          flexDirection: 'column',
          gap: 6 * k,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ ...grotesk, fontSize: 40 * k, color: refattura.graphite }}>
            {data.supplier}
          </span>
          <span style={{ ...mono, fontSize: 25 * k, color: refattura.pencil }}>{data.country}</span>
        </div>
        <div
          style={{ ...mono, fontSize: 26 * k, letterSpacing: '0.2em', color: refattura.inkBlue }}
        >
          INVOICE
        </div>
        {row('Invoice no.', data.number)}
        {row('Amount', data.amount)}
        {row('VAT', data.vat, markVat)}
      </div>
      {children}
    </Sheet>
  );
};

/** Uneven rubber-stamp ink: speckles where the ink did not take. */
const InkFilter: React.FC<{ id: string; seed: number }> = ({ id, seed }) => (
  <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed={seed} result="n" />
    <feColorMatrix
      in="n"
      type="matrix"
      values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3.2 0 0 0 2.55"
      result="m"
    />
    <feComposite in="SourceGraphic" in2="m" operator="in" />
  </filter>
);

export type StampTone = 'ok' | 'no';
const STAMP_INK: Record<StampTone, string> = { ok: refattura.stampGreen, no: refattura.stampRed };

/** A rubber stamp, ink only (it sits on white paper), centered on x, y. */
export const VerdictStamp: React.FC<{
  id: string;
  x: number;
  y: number;
  word: string;
  tone: StampTone;
  size?: number;
  rotate?: number;
  /** Paper behind the stamp, for a stamp that does not sit on a white card. */
  paperBehind?: boolean;
}> = ({ id, x, y, word, tone, size = 96, rotate = -8, paperBehind = false }) => {
  const ink = STAMP_INK[tone];
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%, -50%) rotate(${rotate}deg)`,
      }}
    >
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <defs>
          <InkFilter id={id} seed={id.length * 7 + 3} />
        </defs>
      </svg>
      <div
        style={{
          ...grotesk,
          fontSize: size,
          lineHeight: 1,
          letterSpacing: '0.05em',
          whiteSpace: 'nowrap',
          color: ink,
          border: `${size * 0.1}px solid ${ink}`,
          borderRadius: size * 0.24,
          padding: `${size * 0.14}px ${size * 0.36}px ${size * 0.08}px`,
          background: paperBehind ? paper.white : 'transparent',
          boxShadow: paperBehind ? `0 0 0 ${size * 0.08}px ${paper.white}` : undefined,
          filter: `url(#${id})`,
        }}
      >
        {word}
      </div>
    </div>
  );
};

/** The mascot standing still in a pose, feet on `feet`, centered on x. */
export const Mascot: React.FC<{
  id: string;
  x: number;
  feet: number;
  width: number;
  pose: PoseName;
  p: CutoutPalette;
  eyes?: Eyes;
  hold?: { left?: PropKind; right?: PropKind };
  lean?: number;
  gaze?: { x: number; y: number };
}> = ({ id, x, feet, width, pose, p, eyes = 'open', hold, lean, gaze }) => {
  const frame = useCurrentFrame();
  const s = width / 400;
  return (
    <InvoiceRoll
      width={width}
      cues={[{ at: 0, pose }]}
      seed={id}
      pen={p.pen}
      palette={p}
      eyes={eyes}
      hold={hold}
      lean={lean}
      gaze={gaze}
      look={{ limbWidth: 12, roll: p.roll, accent: p.pill, rule: 'oklch(85% 0.04 264)' }}
      defs={<CutoutStickerFilter id={id} frame={frame} />}
      filter={`url(#${id})`}
      style={{ position: 'absolute', left: x - 200 * s, top: feet - 566 * s }}
    />
  );
};

/** A headline: plain parts and one part on the cut-paper label of the palette. */
export type Part = string | { mark: string };

export const Title: React.FC<{
  parts: Part[];
  p: CutoutPalette;
  size: number;
  x: number;
  y: number;
  width?: number;
  color?: string;
  lineHeight?: number;
  align?: 'left' | 'center';
  style?: React.CSSProperties;
}> = ({ parts, p, size, x, y, width = W - 2 * x, color, lineHeight = 1.02, align, style }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width,
      ...head,
      fontSize: size,
      lineHeight,
      letterSpacing: '-0.01em',
      color: color ?? p.text,
      textAlign: align,
      ...style,
    }}
  >
    {parts.map((part, i) =>
      typeof part === 'string' ? (
        <span key={i}>{part}</span>
      ) : (
        <Highlight
          key={i}
          kind="label"
          color={p.highlight.color}
          textColor={p.highlight.text}
          descender={hasDescender(part.mark)}
        >
          {part.mark}
        </Highlight>
      ),
    )}
  </div>
);

/** Small uppercase label in DM Mono (the kicker of the reels). */
export const Kicker: React.FC<{
  text: string;
  x: number;
  y: number;
  color: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({ text, x, y, color, size = 28, style }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      ...mono,
      fontSize: size,
      letterSpacing: '0.18em',
      textTransform: 'uppercase',
      color,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {text}
  </div>
);

/** Free text block. */
export const Text: React.FC<{
  x: number;
  y: number;
  width?: number;
  size: number;
  color: string;
  font?: 'head' | 'mono' | 'grotesk';
  lineHeight?: number;
  align?: 'left' | 'center' | 'right';
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ x, y, width, size, color, font = 'head', lineHeight = 1.12, align, style, children }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width,
      ...(font === 'head' ? head : font === 'mono' ? mono : grotesk),
      fontSize: size,
      lineHeight,
      color,
      textAlign: align,
      ...style,
    }}
  >
    {children}
  </div>
);

/** The real Refattura logotype (702x133), only on white paper (brand.md). */
export const Logotype: React.FC<{ x: number; y: number; width: number; tilt?: number }> = ({
  x,
  y,
  width,
  tilt = 0,
}) => (
  <Img
    src={staticFile('brand/logotype.svg')}
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width,
      height: (width * 133) / 702,
      transform: `rotate(${tilt}deg)`,
    }}
  />
);

/** Scalloped edge between two paper colors, as a vertical cut from top to bottom. */
export function scallopEdge(x0: number, amp: number, seed: number, height = H): string {
  const pts: string[] = [];
  for (let y = -20; y <= height + 20; y += 10) {
    const x = x0 + amp * Math.sin(y / 150 + seed) + amp * 0.35 * Math.sin(y / 47 + seed * 2);
    pts.push(`${x.toFixed(1)},${y}`);
  }
  return pts.join(' ');
}
