import { cutoutPalette, paper, refattura } from '@reelkit/brand';
import { Frond, StarBloom } from '../cutouts/motifs';
import { COPY, INVOICES, SLIDES, SUMMARY } from './content';
import {
  Cut,
  FROZEN,
  head,
  InvoiceCard,
  Logotype,
  mono,
  Sheet,
  Slide,
  Text,
  Title,
  VerdictStamp,
} from './kit';
import { Pen } from './pen';

/**
 * Direction C, "Scheda": a fixed system meant to be saved. Every slide is the same white
 * sheet on Blu Refattura paper, with a header, a page number and binder tabs on the right edge
 * (the current one in white, sticking out); only the content changes. The last slide is the
 * summary table. References: editorial template systems (one grid, every slide), office
 * binders and ledgers from the world of Refattura.
 */
const blu = cutoutPalette('blu');
const ghiaccio = cutoutPalette('ghiaccio');
const f = FROZEN;

const SHEET = { x: 64, y: 78, w: 930, h: 1194 } as const;
const PAD = 72;
const INNER = SHEET.w - 2 * PAD;
const TAB = { top: 150, step: 178, h: 150 } as const;
const TAB_COLORS = [
  paper.sky,
  paper.lavender,
  paper.sky,
  paper.lavender,
  paper.sky,
  paper.lavender,
];

const ink = refattura.graphite;
const pencil = refattura.pencil;

/** The page: blue paper, motifs behind, binder tabs, the sheet with header and footer. */
const Page: React.FC<{ n: number; children: React.ReactNode }> = ({ n, children }) => (
  <Slide bg={blu.bg} id={`sc${n}`}>
    <Cut id={`sc${n}bg`}>
      <Frond
        f={f}
        x={40}
        y={1380}
        height={420}
        scale={1.2}
        rotate={-10}
        color={paper.navy}
        seed="sc1"
      />
      <StarBloom f={f} x={1040} y={60} r={110} points={9} color={paper.navy} seed="sc2" />
    </Cut>
    {/* Binder tabs behind the sheet: the current page sticks out in white. */}
    <Cut id={`sc${n}tabs`} scale={5}>
      {Array.from({ length: SLIDES }, (_, i) => {
        const y = TAB.top + i * TAB.step;
        const current = i === n - 1;
        const right = SHEET.x + SHEET.w + (current ? 64 : 40);
        return (
          <path
            key={i}
            d={`M ${SHEET.x + SHEET.w - 40} ${y} L ${right - 18} ${y + 6} Q ${right} ${y + 8} ${right} ${y + 26} L ${right} ${y + TAB.h - 26} Q ${right} ${y + TAB.h - 8} ${right - 18} ${y + TAB.h - 6} L ${SHEET.x + SHEET.w - 40} ${y + TAB.h} Z`}
            fill={current ? paper.white : TAB_COLORS[i]}
          />
        );
      })}
    </Cut>
    {Array.from({ length: SLIDES }, (_, i) => (
      <div
        key={i}
        style={{
          position: 'absolute',
          left: SHEET.x + SHEET.w + (i === n - 1 ? 14 : 2),
          top: TAB.top + i * TAB.step + TAB.h / 2 - 18,
          width: 40,
          textAlign: 'center',
          ...mono,
          fontSize: 28,
          color: i === n - 1 ? refattura.inkBlue : paper.navy,
        }}
      >
        {i + 1}
      </div>
    ))}
    <Sheet
      id={`sc${n}sheet`}
      x={SHEET.x}
      y={SHEET.y}
      w={SHEET.w}
      h={SHEET.h}
      tilt={-0.6}
      radius={14}
    >
      <div
        style={{
          position: 'absolute',
          left: PAD,
          right: PAD,
          top: 58,
          display: 'flex',
          justifyContent: 'space-between',
          ...mono,
          fontSize: 24,
          letterSpacing: '0.16em',
          color: pencil,
          textTransform: 'uppercase',
        }}
      >
        <span />
        <span style={{ letterSpacing: '0.06em', textTransform: 'none' }}>
          pag. {n} di {SLIDES}
        </span>
      </div>
      <div
        style={{
          position: 'absolute',
          left: PAD,
          right: PAD,
          top: 108,
          height: 3,
          background: refattura.ruleLine,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: PAD,
          right: PAD,
          bottom: 104,
          height: 3,
          background: refattura.ruleLine,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: PAD,
          right: PAD,
          bottom: 52,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Logotype x={0} y={0} width={190} />
        <span style={{ ...mono, fontSize: 24, color: pencil, letterSpacing: '0.06em' }}>
          refattura.it
        </span>
      </div>
      <div style={{ position: 'absolute', left: PAD, top: 0, width: INNER, height: SHEET.h }}>
        {children}
      </div>
    </Sheet>
  </Slide>
);

/** A row of a ledger table with a hairline under it. */
const Row: React.FC<{ y: number; h: number; children: React.ReactNode }> = ({ y, h, children }) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: y,
      width: INNER,
      height: h,
      display: 'flex',
      alignItems: 'center',
      borderBottom: `3px solid ${refattura.ruleLine}`,
    }}
  >
    {children}
  </div>
);

const Fact: React.FC<{ y: number; label: string; value: string; strong?: boolean }> = ({
  y,
  label,
  value,
  strong,
}) => (
  <Row y={y} h={104}>
    <span
      style={{
        ...mono,
        fontSize: 28,
        color: pencil,
        width: 270,
        flexShrink: 0,
        letterSpacing: '0.04em',
      }}
    >
      {label}
    </span>
    <span
      style={{
        ...head,
        fontSize: 44,
        color: strong ? refattura.inkBlue : ink,
        whiteSpace: 'nowrap',
      }}
    >
      {value}
    </span>
  </Row>
);

const Cover: React.FC = () => (
  <Page n={1}>
    <Title
      parts={[`${COPY.cover.a} `, { mark: COPY.cover.b }]}
      p={ghiaccio}
      size={128}
      x={0}
      y={168}
      width={INNER}
      color={ink}
    />
    <Text x={0} y={452} width={INNER} size={50} color={ink}>
      {COPY.cover.sub}
    </Text>
    {SUMMARY.map((s, i) => (
      <Row key={s.name} y={560 + i * 76} h={76}>
        <span style={{ ...mono, fontSize: 26, color: pencil, width: 64 }}>
          {String(i + 1).padStart(2, '0')}
        </span>
        <span style={{ ...head, fontSize: 42, color: ink, flex: 1 }}>{s.name}</span>
        <span
          style={{
            width: 120,
            height: 52,
            borderRadius: 12,
            border: `3px dashed ${refattura.fieldRule}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            ...head,
            fontSize: 36,
            color: refattura.inkBlue,
          }}
        >
          ?
        </span>
      </Row>
    ))}
  </Page>
);

const Check: React.FC<{ y: number; n: string; title: string; note: string }> = ({
  y,
  n,
  title,
  note,
}) => (
  <div
    style={{
      position: 'absolute',
      left: 0,
      top: y,
      width: INNER,
      display: 'flex',
      gap: 30,
      alignItems: 'flex-start',
    }}
  >
    <div
      style={{
        width: 72,
        height: 72,
        flexShrink: 0,
        borderRadius: 14,
        border: `4px solid ${ink}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...head,
        fontSize: 40,
        color: ink,
      }}
    >
      {n}
    </div>
    <div>
      <div style={{ ...head, fontSize: 54, color: ink, lineHeight: 1.05 }}>{title}</div>
      <div style={{ ...mono, fontSize: 28, color: pencil, marginTop: 10 }}>{note}</div>
    </div>
  </div>
);

const Rule: React.FC = () => (
  <Page n={2}>
    <Title
      parts={['Prima guarda la ', { mark: 'fattura' }]}
      p={ghiaccio}
      size={100}
      x={0}
      y={168}
      width={INNER}
      color={ink}
    />
    <Check y={432} n="1" title={COPY.rule.one} note="nome e paese del fornitore" />
    <Check y={600} n="2" title={COPY.rule.two} note="la riga VAT della fattura" />
    <InvoiceCard id="scRuleCard" x={60} y={790} w={560} data={INVOICES.openai} tilt={-2} />
    <Pen id="scRulePen" width={INNER} strokeWidth={6}>
      <ellipse
        cx={460}
        cy={1012}
        rx={160}
        ry={38}
        stroke={refattura.inkBlue}
        transform="rotate(-3 460 1012)"
      />
    </Pen>
  </Page>
);

const Verdict: React.FC<{
  n: number;
  title: string;
  size: number;
  factsY: number;
  facts: Array<[string, string, boolean?]>;
  stamp: string;
  tone: 'ok' | 'no';
  note: string;
}> = ({ n, title, size, factsY, facts, stamp, tone, note }) => {
  const noteY = factsY + facts.length * 104 + 44;
  return (
    <Page n={n}>
      <Text x={0} y={160} size={26} font="mono" color={pencil} style={{ letterSpacing: '0.16em' }}>
        FORNITORE
      </Text>
      <Text x={0} y={204} width={INNER} size={size} color={ink} lineHeight={1}>
        {title}
      </Text>
      {facts.map(([label, value, strong], i) => (
        <Fact key={label} y={factsY + i * 104} label={label} value={value} strong={strong} />
      ))}
      <Text x={0} y={noteY} width={INNER} size={44} color={ink}>
        {note}
      </Text>
      <VerdictStamp
        id={`sc${n}stamp`}
        x={INNER / 2}
        y={Math.min(990, noteY + 230)}
        word={stamp}
        tone={tone}
        size={tone === 'ok' ? 104 : 140}
        rotate={-8}
      />
    </Page>
  );
};

const Summary: React.FC = () => (
  <Page n={6}>
    <Title
      parts={[{ mark: 'Riepilogo' }]}
      p={ghiaccio}
      size={100}
      x={0}
      y={160}
      width={INNER}
      color={ink}
    />
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 316,
        width: INNER,
        display: 'flex',
        ...mono,
        fontSize: 22,
        letterSpacing: '0.14em',
        color: pencil,
      }}
    >
      <span style={{ flex: 1 }}>FORNITORE</span>
      <span style={{ width: 200, whiteSpace: 'nowrap', fontSize: 19 }}>IVA IN FATTURA</span>
      <span style={{ width: 190, textAlign: 'right' }}>AUTOFATTURA</span>
    </div>
    {SUMMARY.map((s, i) => {
      const yes = s.autofattura === 'TD17';
      const tone = yes ? refattura.stampGreen : refattura.stampRed;
      return (
        <Row key={s.name} y={350 + i * 86} h={86}>
          <span style={{ ...head, fontSize: 40, color: ink, flex: 1 }}>{s.name}</span>
          <span style={{ ...mono, fontSize: 30, color: ink, width: 200 }}>{s.vat}</span>
          <span style={{ width: 190, display: 'flex', justifyContent: 'flex-end' }}>
            <span
              style={{
                ...head,
                fontSize: 32,
                color: tone,
                border: `4px solid ${tone}`,
                borderRadius: 12,
                padding: '2px 18px 4px',
                transform: `rotate(${i % 2 ? 2 : -2}deg)`,
              }}
            >
              {yes ? 'TD17' : 'no'}
            </span>
          </span>
        </Row>
      );
    })}
    <Text x={0} y={900} width={INNER} size={46} color={ink}>
      {COPY.cta.title}:
    </Text>
    <Text x={0} y={960} size={52} font="mono" color={refattura.inkBlue}>
      {COPY.cta.site}
    </Text>
  </Page>
);

const SLIDE_LIST: React.FC[] = [
  Cover,
  Rule,
  () => (
    <Verdict
      n={3}
      title={COPY.meta.title}
      size={120}
      factsY={372}
      facts={[
        ['Chi fattura', 'Meta Platforms Ireland'],
        ['IVA in fattura', 'no'],
        ['Autofattura', 'sì, TD17', true],
      ]}
      stamp="SÌ · TD17"
      tone="ok"
      note="L'IVA la integri tu, con il TD17."
    />
  ),
  () => (
    <Verdict
      n={4}
      title="OpenAI e Figma"
      size={100}
      factsY={352}
      facts={[
        ['Chi fattura', 'un fornitore estero'],
        ['IVA in fattura', 'no'],
        ['Autofattura', 'sì, TD17', true],
      ]}
      stamp="SÌ · TD17"
      tone="ok"
      note="Stessa regola di Meta Ads."
    />
  ),
  () => (
    <Verdict
      n={5}
      title={COPY.no.names}
      size={84}
      factsY={486}
      facts={[
        ['IVA in fattura', 'sì, 22%'],
        ['Autofattura', 'no', true],
      ]}
      stamp="NO"
      tone="no"
      note="Con il TD17 conteresti l'IVA due volte."
    />
  ),
  Summary,
];

export const Scheda: React.FC<{ slide: number }> = ({ slide }) => {
  const C = SLIDE_LIST[slide] ?? Cover;
  return <C />;
};
