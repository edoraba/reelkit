import { cutoutPalette, paper, refattura } from '@reelkit/brand';
import { useCurrentFrame } from 'remotion';
import { Blob, Frond, Kelp, Palmette, StarBloom, Sun, WaveBand } from '../cutouts/motifs';
import { CutoutStickerFilter } from '../cutouts/paper';
import { COPY, INVOICES } from './content';
import {
  Cut,
  FROZEN,
  H,
  head,
  InvoiceCard,
  Logotype,
  Mascot,
  Sheet,
  Slide,
  Text,
  Title,
  VerdictStamp,
  W,
} from './kit';
import { Pen } from './pen';

/**
 * Direction D, "Storia": the mascot tells the carousel like a comic. Every slide is a cut-paper
 * scene of the reels (palette, motifs, the wave band of the lane) with the mascot big at the
 * bottom, a paper speech bubble and the invoice it is dealing with. The cover tears open on the
 * next scene at its right edge. References: character-led carousels and mascot ads (Dribbble).
 */
const f = FROZEN;
const blu = cutoutPalette('blu');
const ghiaccio = cutoutPalette('ghiaccio');
const azzurro = cutoutPalette('azzurro');
const lavanda = cutoutPalette('lavanda');
const notte = cutoutPalette('notte');

const FEET = 1268;

/** A paper speech bubble with a tail toward the speaker; the text on it stays crisp. */
const Bubble: React.FC<{
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tail: { x: number; y: number };
  size?: number;
  children: React.ReactNode;
}> = ({ id, x, y, w, h, tail, size = 54, children }) => {
  const frame = useCurrentFrame();
  const base = Math.max(x + 70, Math.min(x + w - 140, tail.x - 60));
  return (
    <>
      <svg
        width={W}
        height={H}
        style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}
      >
        <defs>
          <CutoutStickerFilter id={id} frame={frame} border={9} />
        </defs>
        <g filter={`url(#${id})`}>
          <rect x={x} y={y} width={w} height={h} rx={40} fill={paper.white} />
          <polygon
            points={`${base},${y + h - 4} ${base + 80},${y + h - 4} ${tail.x},${tail.y}`}
            fill={paper.white}
          />
        </g>
      </svg>
      <div
        style={{
          position: 'absolute',
          left: x + 44,
          top: y,
          width: w - 88,
          height: h,
          display: 'flex',
          alignItems: 'center',
          ...head,
          fontSize: size,
          lineHeight: 1.1,
          color: refattura.graphite,
        }}
      >
        <div>{children}</div>
      </div>
    </>
  );
};

/** The lane at the bottom: a scalloped band in a color visible on the paper. */
const Lane: React.FC<{ id: string; color: string }> = ({ id, color }) => (
  <Cut id={id}>
    <WaveBand f={f} x={-40} y={1300} width={1160} scallops={7} h={24} depth={90} color={color} />
  </Cut>
);

/** A small paper note with a question mark, floating around the thinking mascot. */
const Doubt: React.FC<{ id: string; x: number; y: number; tilt: number }> = ({
  id,
  x,
  y,
  tilt,
}) => (
  <Sheet id={id} x={x} y={y} w={190} h={150} tilt={tilt} radius={12}>
    {[34, 58, 82].map((t) => (
      <div
        key={t}
        style={{
          position: 'absolute',
          left: 22,
          top: t,
          width: t === 82 ? 70 : 110,
          height: 8,
          borderRadius: 4,
          background: refattura.ruleLine,
        }}
      />
    ))}
    <div
      style={{
        position: 'absolute',
        right: 20,
        bottom: 6,
        ...head,
        fontSize: 96,
        lineHeight: 1,
        color: refattura.inkBlue,
      }}
    >
      ?
    </div>
  </Sheet>
);

const Cover: React.FC = () => (
  <Slide bg={blu.bg} id="sy1">
    <Cut id="sy1m">
      <StarBloom f={f} x={985} y={1090} r={95} points={9} color={paper.lavender} seed="sy1" />
      <Frond
        f={f}
        x={90}
        y={1320}
        height={360}
        scale={1.15}
        rotate={-10}
        color={paper.navy}
        seed="sy1f"
      />
      {/* The next scene shows through a torn edge on the right. */}
      <path
        d={`M ${W + 10} -10 L 1012 -10 C 1040 160, 990 300, 1022 470 S 1000 760, 1030 940 S 1004 1200, 1026 ${H + 10} L ${W + 10} ${H + 10} Z`}
        fill={ghiaccio.bg}
      />
    </Cut>
    <Lane id="sy1l" color={paper.navy} />
    <Title
      parts={[`${COPY.cover.a} `, { mark: COPY.cover.b }]}
      p={blu}
      size={128}
      x={96}
      y={160}
      width={860}
    />
    <Text x={96} y={452} width={600} size={50} color={blu.text}>
      {COPY.cover.sub}
    </Text>
    <Doubt id="sy1d1" x={660} y={560} tilt={8} />
    <Doubt id="sy1d2" x={110} y={700} tilt={-9} />
    <Doubt id="sy1d3" x={720} y={840} tilt={-4} />
    <Mascot id="sy1m1" x={470} feet={FEET} width={470} pose="think" p={blu} eyes="half" />
  </Slide>
);

const Rule: React.FC = () => (
  <Slide bg={ghiaccio.bg} id="sy2">
    <Cut id="sy2m">
      <Palmette f={f} x={980} y={1240} lobes={7} length={170} color={paper.violet} />
      <Blob f={f} x={70} y={70} r={120} color={paper.blue} seed="sy2" />
    </Cut>
    <Lane id="sy2l" color={paper.navy} />
    <Bubble id="sy2b" x={80} y={120} w={920} h={230} tail={{ x: 760, y: 560 }}>
      Prima guardo chi la manda e se c'è l'IVA italiana.
    </Bubble>
    <InvoiceCard id="sy2card" x={70} y={470} w={560} data={INVOICES.openai} tilt={-4} />
    <Pen id="sy2pen" strokeWidth={6}>
      <ellipse
        cx={470}
        cy={680}
        rx={160}
        ry={38}
        stroke={paper.blue}
        transform="rotate(-6 470 680)"
      />
    </Pen>
    <Mascot
      id="sy2m1"
      x={790}
      feet={FEET}
      width={440}
      pose="hold"
      p={ghiaccio}
      hold={{ right: 'magnifier' }}
    />
  </Slide>
);

const Meta: React.FC = () => (
  <Slide bg={azzurro.bg} id="sy3">
    <Cut id="sy3m">
      <Sun f={f} x={150} y={1120} r={70} color={paper.white} />
      <Kelp f={f} x={1000} y={1290} height={360} width={52} color={paper.navy} />
    </Cut>
    <Lane id="sy3l" color={paper.navy} />
    <Bubble id="sy3b" x={80} y={110} w={920} h={230} tail={{ x: 800, y: 600 }}>
      Meta Ads arriva senza IVA: la integri con il TD17.
    </Bubble>
    <InvoiceCard id="sy3card" x={60} y={440} w={620} data={INVOICES.meta} tilt={3} />
    <VerdictStamp id="sy3ok" x={360} y={790} word="SÌ · TD17" tone="ok" size={78} rotate={-9} />
    <Mascot
      id="sy3m1"
      x={810}
      feet={FEET}
      width={430}
      pose="stamp"
      p={azzurro}
      hold={{ right: 'stamp' }}
      eyes="happy"
    />
  </Slide>
);

const More: React.FC = () => (
  <Slide bg={lavanda.bg} id="sy4">
    <Cut id="sy4m">
      <StarBloom f={f} x={990} y={1180} r={90} points={8} color={paper.violet} seed="sy4" />
      <Frond
        f={f}
        x={60}
        y={1330}
        height={300}
        scale={1}
        rotate={-8}
        color={paper.navy}
        seed="sy4f"
      />
    </Cut>
    <Lane id="sy4l" color={paper.navy} />
    <Bubble id="sy4b" x={80} y={110} w={920} h={170} tail={{ x: 840, y: 580 }}>
      Lo stesso per OpenAI e Figma.
    </Bubble>
    <InvoiceCard id="sy4a" x={40} y={380} w={520} data={INVOICES.openai} tilt={-5} />
    <InvoiceCard id="sy4b2" x={110} y={600} w={520} data={INVOICES.figma} tilt={3} />
    <VerdictStamp id="sy4ok" x={380} y={890} word="SÌ · TD17" tone="ok" size={72} rotate={-7} />
    <Mascot id="sy4m1" x={860} feet={FEET} width={430} pose="point" p={lavanda} eyes="open" />
  </Slide>
);

const No: React.FC = () => (
  <Slide bg={notte.bg} id="sy5">
    <Cut id="sy5m">
      <Blob f={f} x={1010} y={1200} r={110} color={paper.blue} seed="sy5" />
      <StarBloom f={f} x={80} y={1190} r={70} points={7} color={paper.sky} seed="sy5s" />
    </Cut>
    <Lane id="sy5l" color={paper.blue} />
    <Bubble id="sy5b" x={80} y={100} w={920} h={270} tail={{ x: 820, y: 640 }} size={50}>
      AWS, Google Workspace e Microsoft 365 hanno già l'IVA italiana. Qui niente TD17.
    </Bubble>
    <InvoiceCard id="sy5a" x={40} y={470} w={520} data={INVOICES.aws} tilt={-4} />
    <InvoiceCard id="sy5w" x={100} y={680} w={520} data={INVOICES.workspace} tilt={3} />
    <VerdictStamp
      id="sy5no"
      x={230}
      y={1010}
      word="NO"
      tone="no"
      size={120}
      rotate={-12}
      paperBehind
    />
    <Mascot id="sy5m1" x={870} feet={FEET} width={430} pose="shrug" p={notte} eyes="wide" />
  </Slide>
);

const Cta: React.FC = () => (
  <Slide bg={blu.bg} id="sy6">
    <Cut id="sy6m">
      <StarBloom f={f} x={960} y={150} r={90} points={9} color={paper.lavender} seed="sy6" />
      <Frond
        f={f}
        x={80}
        y={1320}
        height={330}
        scale={1.1}
        rotate={-8}
        color={paper.navy}
        seed="sy6f"
      />
    </Cut>
    <Lane id="sy6l" color={paper.navy} />
    <Sheet id="sy6logo" x={110} y={150} w={700} h={210} tilt={-2.5}>
      <Logotype x={65} y={(210 - (570 * 133) / 702) / 2} width={570} />
    </Sheet>
    <Bubble id="sy6b" x={80} y={440} w={720} h={250} tail={{ x: 760, y: 840 }}>
      Trovi una guida per ogni fornitore su refattura.it
    </Bubble>
    <Text x={96} y={800} size={64} font="mono" color={paper.sky}>
      {COPY.cta.site}
    </Text>
    <Text
      x={96}
      y={900}
      width={480}
      size={30}
      font="mono"
      color={blu.text}
      style={{ letterSpacing: '0.04em', opacity: 0.9 }}
    >
      {COPY.cta.save}
    </Text>
    <Mascot id="sy6m1" x={830} feet={FEET} width={440} pose="wave" p={blu} eyes="happy" />
  </Slide>
);

const SLIDE_LIST = [Cover, Rule, Meta, More, No, Cta];

export const Storia: React.FC<{ slide: number }> = ({ slide }) => {
  const C = SLIDE_LIST[slide] ?? Cover;
  return <C />;
};
