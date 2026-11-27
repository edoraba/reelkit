import {
  cutoutPalette,
  headlineFamily,
  paper,
  pickerFor,
  type CutoutPalette,
} from '@reelkit/brand';
import { Blob, Frond, StarBloom, WaveBand } from '../cutouts/motifs';
import { Magnifier } from '../cutouts/office';
import { COPY, SLIDES } from './content';
import {
  Cut,
  FROZEN,
  head,
  Kicker,
  Logotype,
  Mascot,
  mono,
  Sheet,
  Slide,
  Text,
  Title,
  VerdictStamp,
} from './kit';

/**
 * Direction B, "Manifesto": every slide is a poster built around one giant word or number cut
 * from stacked paper in tones of the same family (each layer at least 2:1 on the one below,
 * D-026), with very little text around it. Palettes alternate dark and light. References:
 * editorial B2B data carousels (one big number per slide) and layered tonal paper.
 */

/** A giant word cut three times from paper and stacked with an offset, front first. */
const Layered: React.FC<{
  id: string;
  text: string;
  x: number;
  y: number;
  size: number;
  colors: readonly string[];
  step?: number;
  anchor?: 'start' | 'middle' | 'end';
  rotate?: number;
}> = ({ id, text, x, y, size, colors, step = 14, anchor = 'start', rotate = 0 }) => (
  <Cut id={id} scale={6} freq={0.012}>
    <g
      transform={`rotate(${rotate} ${x} ${y})`}
      fontFamily={headlineFamily}
      fontWeight={800}
      fontSize={size}
      textAnchor={anchor}
    >
      {[...colors].reverse().map((c, i) => {
        const k = colors.length - 1 - i;
        return (
          <text key={c + i} x={x + k * step} y={y + k * step} fill={c}>
            {text}
          </text>
        );
      })}
    </g>
  </Cut>
);

/** Slide number in the top right corner, like a page of a printed poster series. */
const Folio: React.FC<{ n: number; color: string }> = ({ n, color }) => (
  <div
    style={{
      position: 'absolute',
      right: 96,
      top: 112,
      ...mono,
      fontSize: 26,
      letterSpacing: '0.14em',
      color,
      opacity: 0.8,
    }}
  >
    {n}/{SLIDES}
  </div>
);

const objectColors = (p: CutoutPalette) => ({
  a: p.motifs[0],
  b: p.motifs[1],
  c: p.motifs[2],
  hole: p.bg,
  ink: p.text,
  pick: pickerFor(p),
});

const notte = cutoutPalette('notte');
const ghiaccio = cutoutPalette('ghiaccio');
const blu = cutoutPalette('blu');
const lavanda = cutoutPalette('lavanda');
const viola = cutoutPalette('viola');
const azzurro = cutoutPalette('azzurro');
const f = FROZEN;

const Cover: React.FC = () => (
  <Slide bg={notte.bg} id="mf1">
    <Cut id="mf1m">
      <StarBloom f={f} x={930} y={330} r={150} points={11} color={paper.violet} seed="mf1" />
      <Blob f={f} x={1030} y={1310} r={130} color={paper.blue} seed="mf1b" />
    </Cut>
    <Folio n={1} color={notte.text} />
    <Text x={96} y={176} size={104} color={notte.text}>
      {COPY.cover.a}
    </Text>
    <Layered
      id="mf1si"
      text="SÌ"
      x={90}
      y={700}
      size={460}
      colors={[paper.white, paper.sky, paper.blue]}
      rotate={-3}
    />
    <Text x={600} y={560} size={150} color={paper.sky} style={{ transform: 'rotate(-8deg)' }}>
      o
    </Text>
    <Layered
      id="mf1no"
      text="NO?"
      x={990}
      y={1110}
      size={420}
      colors={[paper.lavender, paper.blue, paper.sky]}
      anchor="end"
      rotate={-4}
    />
    <Text x={96} y={1196} width={640} size={44} color={notte.text}>
      {COPY.cover.sub}
    </Text>
  </Slide>
);

const Rule: React.FC = () => (
  <Slide bg={ghiaccio.bg} id="mf2">
    <Cut id="mf2m">
      <Magnifier
        f={f}
        x={735.6}
        y={404}
        scale={2.9}
        start={0}
        {...objectColors(ghiaccio)}
        a={paper.blue}
        b={paper.violet}
      />
      <WaveBand
        f={f}
        x={-40}
        y={1300}
        width={1160}
        scallops={7}
        h={22}
        depth={90}
        color={paper.navy}
      />
    </Cut>
    <Text
      x={820}
      y={430}
      size={128}
      color={ghiaccio.text}
      style={{ transform: 'translate(-50%, -50%) rotate(-6deg)', whiteSpace: 'nowrap' }}
    >
      IVA?
    </Text>
    <Folio n={2} color={ghiaccio.text} />
    <Title
      parts={['Prima guarda la ', { mark: 'fattura' }]}
      p={ghiaccio}
      size={104}
      x={96}
      y={130}
      width={500}
    />
    {[COPY.rule.one, COPY.rule.two].map((t, i) => (
      <div key={t}>
        <Layered
          id={`mf2n${i}`}
          text={String(i + 1)}
          x={96}
          y={900 + i * 220}
          size={230}
          colors={[paper.blue, paper.navy]}
          step={12}
        />
        <Text x={290} y={760 + i * 220} width={680} size={62} color={ghiaccio.text}>
          {t}
        </Text>
      </div>
    ))}
  </Slide>
);

const Meta: React.FC = () => (
  <Slide bg={blu.bg} id="mf3">
    <Cut id="mf3m">
      <Frond
        f={f}
        x={1010}
        y={1360}
        height={420}
        scale={1.2}
        rotate={14}
        color={paper.navy}
        seed="mf3"
      />
      <StarBloom f={f} x={110} y={1210} r={70} points={8} color={paper.lavender} seed="mf3s" />
    </Cut>
    <Kicker text="Meta Platforms Ireland" x={96} y={112} color={paper.sky} />
    <Folio n={3} color={blu.text} />
    <Text x={96} y={170} size={120} color={blu.text}>
      {COPY.meta.title}
    </Text>
    <VerdictStamp id="mf3ok" x={850} y={250} word="SÌ" tone="ok" size={92} rotate={9} paperBehind />
    <Layered
      id="mf3td"
      text="TD17"
      x={540}
      y={760}
      size={330}
      colors={[paper.white, paper.sky, paper.navy]}
      anchor="middle"
      rotate={-4}
    />
    <Text x={96} y={900} width={820} size={60} color={blu.text}>
      {COPY.meta.body}
    </Text>
  </Slide>
);

/** A cut paper tag with a crisp name on it. */
const Tag: React.FC<{
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  ink: string;
  tilt: number;
  text: string;
  size: number;
}> = ({ id, x, y, w, h, color, ink, tilt, text, size }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: w,
      height: h,
      transform: `rotate(${tilt}deg)`,
    }}
  >
    <Cut id={id} width={w} height={h} scale={8}>
      <polygon
        points={`0,${h * 0.06} ${w * 0.52},0 ${w},${h * 0.05} ${w * 0.99},${h * 0.95} ${w * 0.47},${h} ${w * 0.01},${h * 0.93}`}
        fill={color}
      />
    </Cut>
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...head,
        fontSize: size,
        color: ink,
        lineHeight: 1,
        paddingBottom: size * 0.08,
      }}
    >
      {text}
    </div>
  </div>
);

const More: React.FC = () => (
  <Slide bg={lavanda.bg} id="mf4">
    <Cut id="mf4m">
      <Blob f={f} x={980} y={160} r={170} color={paper.violet} seed="mf4" />
      <Frond
        f={f}
        x={70}
        y={1360}
        height={360}
        scale={1.1}
        rotate={-12}
        color={paper.navy}
        seed="mf4f"
      />
    </Cut>
    <Folio n={4} color={lavanda.text} />
    <Text x={96} y={150} size={104} color={lavanda.text}>
      Anche loro
    </Text>
    <Tag
      id="mf4a"
      x={110}
      y={380}
      w={760}
      h={250}
      color={paper.violet}
      ink={paper.white}
      tilt={-5}
      text="OpenAI"
      size={170}
    />
    <Tag
      id="mf4b"
      x={230}
      y={640}
      w={660}
      h={240}
      color={paper.blue}
      ink={paper.white}
      tilt={4}
      text="Figma"
      size={170}
    />
    <VerdictStamp
      id="mf4ok"
      x={760}
      y={930}
      word="SÌ · TD17"
      tone="ok"
      size={70}
      rotate={-8}
      paperBehind
    />
    <Text x={96} y={1060} width={760} size={56} color={lavanda.text}>
      {COPY.more.body}
    </Text>
  </Slide>
);

const No: React.FC = () => (
  <Slide bg={viola.bg} id="mf5">
    <Cut id="mf5m">
      <StarBloom f={f} x={980} y={1250} r={120} points={10} color={paper.navy} seed="mf5" />
    </Cut>
    <Text
      x={96}
      y={112}
      size={26}
      font="mono"
      color={paper.lavender}
      style={{ letterSpacing: '0.14em' }}
    >
      AWS · GOOGLE WORKSPACE · MICROSOFT 365
    </Text>
    <Folio n={5} color={viola.text} />
    <Title
      parts={["L'IVA italiana ", { mark: "c'è già" }]}
      p={viola}
      size={100}
      x={96}
      y={170}
      width={880}
    />
    <Layered
      id="mf5n"
      text="22%"
      x={520}
      y={860}
      size={400}
      colors={[paper.white, paper.navy, paper.lavender]}
      anchor="middle"
      rotate={-3}
    />
    <VerdictStamp
      id="mf5no"
      x={880}
      y={520}
      word="NO"
      tone="no"
      size={96}
      rotate={11}
      paperBehind
    />
    <Text x={96} y={990} width={860} size={56} color={viola.text}>
      {COPY.no.body}
    </Text>
  </Slide>
);

const Cta: React.FC = () => (
  <Slide bg={azzurro.bg} id="mf6">
    <Cut id="mf6m">
      <WaveBand
        f={f}
        x={-40}
        y={1290}
        width={1160}
        scallops={7}
        h={24}
        depth={90}
        color={paper.navy}
      />
      <StarBloom f={f} x={990} y={1060} r={70} points={9} color={paper.white} seed="mf6" />
    </Cut>
    <Folio n={6} color={azzurro.text} />
    <Sheet id="mf6logo" x={96} y={200} w={760} h={220} tilt={-2.5}>
      <Logotype x={70} y={(220 - (620 * 133) / 702) / 2} width={620} />
    </Sheet>
    <Title
      parts={['Una guida per ', { mark: 'ogni' }, ' fornitore']}
      p={azzurro}
      size={104}
      x={96}
      y={530}
      width={700}
    />
    <Text x={96} y={790} size={64} font="mono" color={paper.navy}>
      {COPY.cta.site}
    </Text>
    <Text
      x={96}
      y={886}
      width={520}
      size={30}
      font="mono"
      color={azzurro.text}
      style={{ letterSpacing: '0.04em' }}
    >
      {COPY.cta.save}
    </Text>
    <Mascot id="mf6m1" x={830} feet={1262} width={380} pose="wave" p={azzurro} eyes="happy" />
  </Slide>
);

const SLIDE_LIST = [Cover, Rule, Meta, More, No, Cta];

export const Manifesto: React.FC<{ slide: number }> = ({ slide }) => {
  const C = SLIDE_LIST[slide] ?? Cover;
  return <C />;
};
