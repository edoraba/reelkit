import { cutoutPalette, paper, pickerFor, type CutoutPalette } from '@reelkit/brand';
import { AbsoluteFill } from 'remotion';
import { Frond, Kelp, Spiral, StarBloom, Sun, WaveBand } from '../cutouts/motifs';
import { Scissors } from '../cutouts/office';
import { Grain } from '../moodboards/kit';
import { COPY, INVOICES, SLIDES } from './content';
import {
  Cut,
  FROZEN,
  H,
  InvoiceCard,
  Logotype,
  Mascot,
  scallopEdge,
  Sheet,
  Text,
  Title,
  VerdictStamp,
  W,
} from './kit';
import { Pen } from './pen';

/**
 * Direction A, "Striscia": one long cut-paper panorama (6 x 1080 px) cut into six slides. Three
 * paper fields (Blu, Ghiaccio, Notte) meet on scalloped edges that cross the slide borders, so
 * every slide shows a strip of the next color; motifs, the scissor line and the mascot sit
 * across the borders and ask for the swipe. Reference: seamless carousels (Dribbble, Behance).
 */
const PANO = W * SLIDES;
const SEAM1 = 2128;
const SEAM2 = 4290;

const blu = cutoutPalette('blu');
const ghiaccio = cutoutPalette('ghiaccio');
const notte = cutoutPalette('notte');

const edge1 = scallopEdge(SEAM1, 52, 1.3);
const edge2 = scallopEdge(SEAM2, 52, 4.1);
const reversed = (pts: string) => pts.split(' ').reverse().join(' ');

const FIELD_A = `-40,-40 ${edge1} -40,${H + 40}`;
const FIELD_B = `${edge1} ${reversed(edge2)}`;
const FIELD_C = `${edge2} ${PANO + 40},${H + 40} ${PANO + 40},-40`;

const objectColors = (p: CutoutPalette) => ({
  a: p.motifs[0],
  b: p.motifs[1],
  c: p.motifs[2],
  hole: p.bg,
  ink: p.text,
  pick: pickerFor(p),
});

/** x of a slide's left edge in the panorama. */
const at = (slide: number, x = 0) => slide * W + x;

const Panorama: React.FC = () => {
  const f = FROZEN;
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: PANO, height: H }}>
      {/* Paper fields. */}
      <Cut id="stFields" width={PANO} scale={10} freq={0.012}>
        <polygon points={FIELD_A} fill={blu.bg} />
        <polygon points={FIELD_B} fill={ghiaccio.bg} />
        <polygon points={FIELD_C} fill={notte.bg} />
      </Cut>
      <Grain id="stGrain" opacity={0.16} width={PANO} height={H} />

      {/* Motifs and the bottom band, each in a color visible on its field. */}
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <defs>
          <clipPath id="stClipAB">
            <polygon points={FIELD_A} />
            <polygon points={FIELD_B} />
          </clipPath>
          <clipPath id="stClipC">
            <polygon points={FIELD_C} />
          </clipPath>
        </defs>
      </svg>
      <Cut id="stMotifs" width={PANO}>
        <g clipPath="url(#stClipAB)">
          <WaveBand
            f={f}
            x={-60}
            y={1270}
            width={SEAM2 + 200}
            scallops={26}
            h={24}
            depth={140}
            color={paper.navy}
          />
        </g>
        <g clipPath="url(#stClipC)">
          <WaveBand
            f={f}
            x={SEAM2 - 200}
            y={1271}
            width={PANO - SEAM2 + 260}
            scallops={14}
            h={24}
            depth={140}
            color={paper.blue}
          />
        </g>
        {/* Slide 1 */}
        <Frond
          f={f}
          x={at(0, 150)}
          y={1290}
          height={360}
          scale={1.15}
          rotate={-8}
          color={paper.navy}
          seed="st1"
        />
        <Spiral f={f} x={at(0, 985)} y={128} r={46} color={paper.sky} />
        {/* Across 1 and 2: a big star. */}
        <StarBloom
          f={f}
          x={at(1, 0)}
          y={560}
          r={138}
          points={9}
          color={paper.lavender}
          seed="st2"
        />
        {/* Slide 2: kelp behind the card. */}
        <Kelp f={f} x={at(1, 990)} y={1250} height={430} width={54} color={paper.sky} />
        {/* Across 3 and 4: the scissor line from the Meta card to the OpenAI and Figma cards. */}
        <path
          d={`M ${at(2, 560)} 905 C ${at(2, 760)} 1110, ${at(2, 980)} 1130, ${at(3, 0)} 1075 S ${at(3, 120)} 1010, ${at(3, 200)} 1000`}
          fill="none"
          stroke={paper.navy}
          strokeWidth={6}
          strokeDasharray="20 16"
          strokeLinecap="round"
        />
        <StarBloom f={f} x={at(3, 0)} y={118} r={64} points={7} color={paper.violet} seed="st3" />
        {/* Across 5 and 6: a sun low on the border. */}
        <Sun f={f} x={at(5, 0)} y={1135} r={74} color={paper.sky} />
        <Frond
          f={f}
          x={at(5, 990)}
          y={1280}
          height={300}
          scale={1}
          rotate={10}
          color={paper.sky}
          seed="st6"
        />
        <Scissors
          f={f}
          x={at(3, 0)}
          y={1080}
          scale={0.85}
          rotate={-24}
          {...objectColors(ghiaccio)}
        />
      </Cut>

      {/* 1. Cover */}
      <Title
        parts={[`${COPY.cover.a} `, { mark: COPY.cover.b }]}
        p={blu}
        size={140}
        x={at(0, 96)}
        y={172}
        width={880}
      />
      <Text x={at(0, 96)} y={500} width={620} size={56} color={blu.text}>
        {COPY.cover.sub}
      </Text>
      <Text
        x={at(0, 96)}
        y={1291}
        size={26}
        font="mono"
        color={blu.text}
        style={{ letterSpacing: '0.16em' }}
      >
        SCORRI →
      </Text>

      {/* 2. The rule: an annotated invoice. */}
      <Title
        parts={['Prima guarda la ', { mark: 'fattura' }]}
        p={blu}
        size={108}
        x={at(1, 96)}
        y={150}
        width={860}
      />
      <InvoiceCard id="stRule" x={at(1, 240)} y={600} w={620} data={INVOICES.openai} tilt={-2} />
      <Pen id="stPen" width={PANO}>
        {/* 1: who sends it */}
        <path
          d={`M ${at(1, 550)} 528 C ${at(1, 490)} 540, ${at(1, 450)} 585, ${at(1, 430)} 624`}
          stroke={paper.white}
        />
        <path
          d={`M ${at(1, 412)} 602 L ${at(1, 430)} 628 L ${at(1, 456)} 612`}
          stroke={paper.white}
        />
        {/* 2: is there Italian VAT */}
        <ellipse
          cx={at(1, 690)}
          cy={853}
          rx={178}
          ry={40}
          stroke={paper.navy}
          transform={`rotate(-3 ${at(1, 690)} 853)`}
        />
        <path
          d={`M ${at(1, 640)} 1015 C ${at(1, 670)} 975, ${at(1, 690)} 940, ${at(1, 692)} 900`}
          stroke={paper.white}
        />
        <path
          d={`M ${at(1, 670)} 918 L ${at(1, 692)} 896 L ${at(1, 712)} 920`}
          stroke={paper.white}
        />
      </Pen>
      <Note n="1" x={at(1, 560)} y={474} text={COPY.rule.one} />
      <Note n="2" x={at(1, 470)} y={1024} text={COPY.rule.two} />

      {/* 3. Meta Ads: yes. */}
      <Title parts={[{ mark: COPY.meta.title }]} p={ghiaccio} size={120} x={at(2, 96)} y={150} />
      <Text x={at(2, 96)} y={318} width={820} size={50} color={ghiaccio.text}>
        {COPY.meta.body}
      </Text>
      <InvoiceCard id="stMeta" x={at(2, 170)} y={540} w={680} data={INVOICES.meta} tilt={2} />
      <VerdictStamp
        id="stOkMeta"
        x={at(2, 610)}
        y={950}
        word="SÌ · TD17"
        tone="ok"
        size={84}
        rotate={-9}
      />

      {/* 4. OpenAI and Figma: yes. */}
      <Title
        parts={['Anche OpenAI e ', { mark: 'Figma' }]}
        p={ghiaccio}
        size={104}
        x={at(3, 96)}
        y={150}
        width={880}
      />
      <Text x={at(3, 96)} y={392} width={860} size={46} color={ghiaccio.text}>
        {COPY.more.body}
      </Text>
      <InvoiceCard id="stOpenai" x={at(3, 170)} y={520} w={600} data={INVOICES.openai} tilt={-4} />
      <InvoiceCard id="stFigma" x={at(3, 320)} y={735} w={600} data={INVOICES.figma} tilt={3} />
      <VerdictStamp
        id="stOkMore"
        x={at(3, 600)}
        y={1080}
        word="SÌ · TD17"
        tone="ok"
        size={76}
        rotate={-7}
      />

      {/* 5. AWS, Google Workspace, Microsoft 365: no. */}
      <Text
        x={at(4, 96)}
        y={140}
        size={26}
        font="mono"
        color={paper.sky}
        style={{ letterSpacing: '0.14em' }}
      >
        AWS · GOOGLE WORKSPACE · MICROSOFT 365
      </Text>
      <Title
        parts={["L'IVA italiana ", { mark: "c'è già" }]}
        p={notte}
        size={104}
        x={at(4, 96)}
        y={196}
        width={880}
      />
      <InvoiceCard id="stAws" x={at(4, 150)} y={500} w={580} data={INVOICES.aws} tilt={-3} />
      <InvoiceCard id="stWs" x={at(4, 330)} y={690} w={580} data={INVOICES.workspace} tilt={2.5} />
      <VerdictStamp
        id="stNo"
        x={at(4, 250)}
        y={905}
        word="NO"
        tone="no"
        size={130}
        rotate={-12}
        paperBehind
      />
      <Text x={at(4, 96)} y={1040} width={840} size={46} color={notte.text}>
        {COPY.no.body}
      </Text>

      {/* 6. Call to action. */}
      <Sheet id="stLogo" x={at(5, 110)} y={240} w={680} h={210} tilt={-2.5}>
        <Logotype x={70} y={(210 - (540 * 133) / 702) / 2} width={540} />
      </Sheet>
      <Title
        parts={['Una guida per ', { mark: 'ogni' }, ' fornitore']}
        p={notte}
        size={88}
        x={at(5, 96)}
        y={540}
        width={660}
      />
      <Text x={at(5, 96)} y={772} size={62} font="mono" color={paper.sky}>
        {COPY.cta.site}
      </Text>
      <Text
        x={at(5, 96)}
        y={866}
        width={560}
        size={28}
        font="mono"
        color={notte.text}
        style={{ opacity: 0.85, letterSpacing: '0.04em' }}
      >
        {COPY.cta.save}
      </Text>

      {/* The mascot walks across slides 1 and 2, then waves on the last one. */}
      <Mascot
        id="stMascot1"
        x={at(1, -10)}
        feet={1246}
        width={400}
        pose="lean-r"
        p={blu}
        eyes="happy"
      />
      <Mascot
        id="stMascot6"
        x={at(5, 850)}
        feet={1246}
        width={340}
        pose="wave"
        p={notte}
        eyes="happy"
      />
    </div>
  );
};

/** A numbered hand note on the blue paper. */
const Note: React.FC<{ n: string; x: number; y: number; text: string }> = ({ n, x, y, text }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      display: 'flex',
      alignItems: 'center',
      gap: 14,
    }}
  >
    <div
      style={{
        width: 50,
        height: 50,
        borderRadius: 25,
        background: paper.sky,
        color: paper.ink,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Headline Digits', 'Sour Gummy', sans-serif",
        fontWeight: 800,
        fontSize: 32,
      }}
    >
      {n}
    </div>
    <Text
      x={0}
      y={0}
      size={44}
      color={paper.white}
      style={{ position: 'relative', whiteSpace: 'nowrap' }}
    >
      {text}
    </Text>
  </div>
);

export const Striscia: React.FC<{ slide: number }> = ({ slide }) => (
  <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: blu.bg }}>
    <div style={{ position: 'absolute', left: -slide * W, top: 0 }}>
      <Panorama />
    </div>
  </AbsoluteFill>
);
