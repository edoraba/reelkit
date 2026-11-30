import { linkedinShadows, linkedinTones, refattura } from '@reelkit/brand';
import { SPLIT_LABELS, type LinkedInSlide } from '@reelkit/schema';
import { CANVAS } from '../../app-ui/canvas';
import { Review } from '../../app-ui/screens/Review';
import { Xml } from '../../app-ui/screens/Xml';
import { balance, font, gradientText, toneColor, TW, type Ground } from './ground';
import { Body, BrandTile, Column, Rule, Title } from './pieces';

/**
 * The six templates of the sober LinkedIn system (D-056), as approved on the LinkedIn lab: Il
 * numero, La regola, Il caso, Il confronto, Il prodotto, La checklist. Each image is a column
 * laid out from the top; every text element is marked `data-fit` for the overflow check.
 */

type Of<T extends LinkedInSlide['template']> = Extract<LinkedInSlide, { template: T }>;
type Props<T extends LinkedInSlide['template']> = { s: Of<T>; g: Ground };

/** Two dates on a line, from the first to the deadline. */
const Timeline: React.FC<{ points: NonNullable<Of<'numero'>['timeline']>; g: Ground }> = ({
  points: [a, b],
  g,
}) => {
  const point = (p: { date: string; label: string }, end: boolean) => (
    <div style={{ width: '46%', textAlign: end ? 'right' : 'left' }}>
      <div style={{ ...font.title, fontSize: 46, letterSpacing: '-0.02em', color: g.text }}>
        {p.date}
      </div>
      <div style={{ ...font.text, fontSize: 30, color: g.quiet, marginTop: 6 }}>{p.label}</div>
    </div>
  );
  return (
    <div data-fit="timeline" style={{ marginTop: 70, width: '100%' }}>
      <div style={{ position: 'relative', height: 28, marginBottom: 26 }}>
        <div
          style={{
            position: 'absolute',
            left: 14,
            right: 14,
            top: 12,
            height: 4,
            borderRadius: 2,
            background: `linear-gradient(90deg, ${g.rule}, ${g.accent})`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 28,
            height: 28,
            borderRadius: 99,
            border: `4px solid ${g.rule}`,
            background: g.bg,
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            width: 28,
            height: 28,
            borderRadius: 99,
            background: g.accent,
          }}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        {point(a, false)}
        {point(b, true)}
      </div>
    </div>
  );
};

/** The invoice amount and the VAT to add, as one bar in two parts. */
const SplitBar: React.FC<{ sp: NonNullable<Of<'numero'>['split']>; g: Ground }> = ({ sp, g }) => {
  const label = (k: string, v: string, end = false) => (
    <div style={{ textAlign: end ? 'right' : 'left' }}>
      <div style={{ ...font.text, fontSize: 28, color: g.quiet }}>{k}</div>
      <div style={{ ...font.mono, fontSize: 40, color: g.text, marginTop: 4 }}>{v}</div>
    </div>
  );
  return (
    <div data-fit="split" style={{ marginTop: 70, width: '100%' }}>
      <div style={{ display: 'flex', height: 64, borderRadius: 14, overflow: 'hidden' }}>
        <div style={{ flex: 1 - sp.share, background: linkedinTones.barOnDark }} />
        <div style={{ flex: sp.share, background: refattura.sheetWhite }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22 }}>
        {label(SPLIT_LABELS.base, sp.base)}
        {label(SPLIT_LABELS.vat(sp.rate), sp.vat, true)}
      </div>
    </div>
  );
};

export const Numero: React.FC<Props<'numero'>> = ({ s, g }) => (
  <Column top={120}>
    <Title title={s.title} highlight={s.highlight} g={g} size={64} />
    <div
      data-fit="big"
      style={{
        marginTop: 30,
        marginLeft: -12,
        ...font.title,
        fontWeight: 700,
        fontSize: 400,
        lineHeight: 0.95,
        letterSpacing: '-0.05em',
        paddingRight: 20,
        ...gradientText(s.bg),
      }}
    >
      {s.big}
    </div>
    <div
      data-fit="unit"
      style={{
        ...font.title,
        fontWeight: 500,
        fontSize: 56,
        letterSpacing: '-0.02em',
        color: g.text,
      }}
    >
      {s.unit}
    </div>
    {s.timeline && <Timeline points={s.timeline} g={g} />}
    {s.split && <SplitBar sp={s.split} g={g} />}
    {s.caption && (
      <Body g={g} size={28} gap={50} field="caption">
        {s.caption}
      </Body>
    )}
  </Column>
);

export const Regola: React.FC<Props<'regola'>> = ({ s, g }) => (
  <Column top={120}>
    <Title title={s.title} highlight={s.highlight} g={g} size={74} />
    {s.rows && (
      <div style={{ marginTop: 90, width: '100%' }}>
        {s.rows.map(({ code, text }, i) => (
          <div
            key={code}
            data-fit="rows"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 40,
              padding: '34px 0',
              borderTop: `1.5px solid ${g.rule}`,
              borderBottom: i === s.rows!.length - 1 ? `1.5px solid ${g.rule}` : undefined,
            }}
          >
            <div
              style={{
                ...font.mono,
                fontSize: 40,
                color: g.accent,
                border: `2.5px solid ${g.accent}`,
                borderRadius: 12,
                padding: '8px 18px',
                minWidth: 160,
                textAlign: 'center',
              }}
            >
              {code}
            </div>
            <div
              style={{ ...font.text, ...balance, fontSize: 36, lineHeight: 1.35, color: g.text }}
            >
              {text}
            </div>
          </div>
        ))}
      </div>
    )}
    {s.brands && (
      <>
        <Body g={g} gap={80}>
          {s.body}
        </Body>
        <div style={{ marginTop: 50, display: 'flex', flexDirection: 'column', gap: 22 }}>
          {s.brands.map((c) => (
            <div
              key={c.name}
              data-fit="brands"
              style={{ display: 'flex', alignItems: 'center', gap: 28 }}
            >
              <BrandTile brand={c} size={96} />
              <div style={{ ...font.title, fontWeight: 600, fontSize: 48, color: g.text }}>
                {c.name}
              </div>
            </div>
          ))}
        </div>
      </>
    )}
  </Column>
);

/**
 * A foreign invoice drawn as a clean document with the month's other invoices stacked under it,
 * the VAT line framed, and a leader from that line straight down to the dot of the note.
 */
export const Caso: React.FC<Props<'caso'>> = ({ s, g }) => {
  const inv = s.invoice;
  const mark = toneColor(s.tone);
  /** Padding of the document; the rows' text starts at PAD (they bleed 20 px into it). */
  const PAD = 56;
  const BOTTOM = 36;
  /** The note sits this far under the document; its dot is DOT px from the note's left edge. */
  const NOTE_GAP = 64;
  const NOTE_H = 78;
  const row = (label: string, value: string, framed = false) => (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        padding: '16px 20px',
        margin: '0 -20px',
        borderRadius: 10,
        outline: framed ? `3px solid ${mark}` : undefined,
        background: framed
          ? `color-mix(in oklch, ${mark} 8%, ${linkedinTones.tintBase})`
          : undefined,
      }}
    >
      <span style={{ ...font.mono, fontSize: 26, color: refattura.pencil }}>{label}</span>
      <span style={{ ...font.mono, fontSize: 32, color: refattura.graphite }}>{value}</span>
    </div>
  );
  return (
    <Column top={120}>
      <Title title={s.title} highlight={s.highlight} g={g} size={66} />
      <div
        style={{
          marginTop: 80,
          alignSelf: 'center',
          width: TW - 80,
          position: 'relative',
          marginBottom: NOTE_GAP + NOTE_H,
        }}
      >
        {[2, 1].map((n) => (
          <div
            key={n}
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 16,
              background: refattura.sheetWhite,
              boxShadow: linkedinShadows.stacked,
              transform: `translate(${n * 22}px, ${-n * 22}px) rotate(${n * 1.6}deg)`,
              opacity: 1 - n * 0.25,
            }}
          />
        ))}
        <div
          data-fit="invoice"
          style={{
            position: 'relative',
            background: refattura.sheetWhite,
            borderRadius: 16,
            boxShadow: linkedinShadows.document,
            padding: `44px ${PAD}px ${BOTTOM}px`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
            <BrandTile brand={{ name: inv.badge ?? inv.supplier, icon: inv.icon }} size={72} />
            <div style={{ flex: 1 }}>
              <div
                style={{ ...font.text, fontWeight: 700, fontSize: 34, color: refattura.graphite }}
              >
                {inv.supplier}
              </div>
              <div style={{ ...font.text, fontSize: 24, color: refattura.pencil, marginTop: 2 }}>
                {inv.branch}
              </div>
            </div>
            <span
              style={{
                ...font.mono,
                fontSize: 24,
                letterSpacing: '0.12em',
                color: refattura.inkBlue,
              }}
            >
              INVOICE
            </span>
          </div>
          <div style={{ height: 1.5, background: refattura.ruleLine, margin: '26px 0 8px' }} />
          {row('Invoice no.', inv.number)}
          {row('Date', inv.date)}
          {row('Amount', inv.amount)}
          {row('VAT', inv.vat, true)}
        </div>
        {/* Leader: from the framed VAT line's bottom edge down to the centre of the note's dot. */}
        <div
          style={{
            position: 'absolute',
            left: PAD - 1.5,
            top: `calc(100% - ${BOTTOM}px)`,
            width: 3,
            height: BOTTOM + NOTE_GAP + NOTE_H / 2,
            background: mark,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: PAD - 6,
            top: `calc(100% - ${BOTTOM + 6}px)`,
            width: 12,
            height: 12,
            borderRadius: 99,
            background: mark,
          }}
        />
        <div
          data-fit="note"
          style={{
            position: 'absolute',
            left: PAD - 34,
            top: `calc(100% + ${NOTE_GAP}px)`,
            height: NOTE_H,
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            background: refattura.sheetWhite,
            border: `2px solid ${mark}`,
            borderRadius: 999,
            padding: '0 34px 0 26px',
            boxShadow: linkedinShadows.note,
            whiteSpace: 'nowrap',
          }}
        >
          <div
            style={{ width: 16, height: 16, borderRadius: 99, background: mark, flex: 'none' }}
          />
          <div style={{ ...font.text, fontWeight: 600, fontSize: 34, color: refattura.graphite }}>
            {s.note}
          </div>
        </div>
      </div>
    </Column>
  );
};

/** Two columns of suppliers' logos or cases, each with its verdict at the bottom. */
export const Confronto: React.FC<Props<'confronto'>> = ({ s, g }) => (
  <Column top={120}>
    <Title title={s.title} highlight={s.highlight} g={g} size={76} />
    <div style={{ marginTop: 90, width: '100%', display: 'flex', gap: 28 }}>
      {s.columns.map((c) => {
        const mark = toneColor(c.tone);
        return (
          <div
            key={c.label}
            data-fit="columns"
            style={{
              flex: 1,
              background: refattura.sheetWhite,
              borderRadius: 20,
              boxShadow: linkedinShadows.card,
              padding: '40px 36px 36px',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 16, height: 16, borderRadius: 99, background: mark }} />
              <div
                style={{ ...font.title, fontWeight: 650, fontSize: 38, color: refattura.graphite }}
              >
                {c.label}
              </div>
            </div>
            <div style={{ height: 1.5, background: refattura.ruleLine, margin: '24px 0 10px' }} />
            {c.brands?.map((b) => (
              <div
                key={b.name}
                style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '22px 0' }}
              >
                <BrandTile brand={b} size={84} />
                <div
                  style={{ ...font.text, fontWeight: 600, fontSize: 34, color: refattura.graphite }}
                >
                  {b.name}
                </div>
              </div>
            ))}
            {c.items?.map((item) => (
              <div
                key={item}
                style={{
                  ...font.text,
                  ...balance,
                  fontWeight: 500,
                  fontSize: 32,
                  lineHeight: 1.3,
                  color: refattura.graphite,
                  padding: '22px 0',
                  borderBottom: `1.5px solid ${refattura.ruleLine}`,
                }}
              >
                {item}
              </div>
            ))}
            {/* Pushes the verdict to the bottom, so both columns end on the same line. */}
            <div style={{ flex: 1, minHeight: 26 }} />
            <div
              style={{
                ...(c.tone === 'code' ? font.mono : font.text),
                fontWeight: 600,
                fontSize: c.tone === 'code' ? 40 : 28,
                color: c.tone === 'code' ? refattura.sheetWhite : mark,
                background:
                  c.tone === 'code'
                    ? refattura.inkBlue
                    : `color-mix(in oklch, ${mark} 9%, ${linkedinTones.tintBase})`,
                borderRadius: c.tone === 'code' ? 12 : 999,
                padding: c.tone === 'code' ? '8px 22px' : '10px 22px',
                alignSelf: 'flex-start',
              }}
            >
              {c.verdict}
            </div>
          </div>
        );
      })}
    </div>
  </Column>
);

/** One state of the Refattura app on a white panel, a window behind, a chip floating out. */
export const Prodotto: React.FC<Props<'prodotto'>> = ({ s, g }) => {
  const k = TW / CANVAS.w;
  return (
    <Column top={120}>
      <Title title={s.title} highlight={s.highlight} g={g} size={72} />
      {/* The app panel has a fixed size, and its window and chip overhang on purpose: not measured. */}
      <div style={{ marginTop: 90, width: TW, height: CANVAS.h * k, position: 'relative' }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: 'translate(36px, -36px)',
            borderRadius: 22,
            background: linkedinTones.windowFill,
            border: `1.5px solid ${linkedinTones.windowLine}`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: refattura.sheetWhite,
            borderRadius: 22,
            overflow: 'hidden',
            boxShadow: linkedinShadows.panel,
          }}
        >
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
        <div
          style={{
            position: 'absolute',
            right: -24,
            bottom: -34,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            background: refattura.sheetWhite,
            borderRadius: 999,
            padding: '14px 28px 14px 18px',
            boxShadow: linkedinShadows.chip,
            ...font.text,
            fontWeight: 600,
            fontSize: 30,
            color: refattura.graphite,
          }}
        >
          <span
            style={{
              width: 34,
              height: 34,
              borderRadius: 99,
              background: refattura.stampGreen,
              color: refattura.sheetWhite,
              display: 'grid',
              placeItems: 'center',
              fontSize: 22,
            }}
          >
            ✓
          </span>
          {s.screen === 'xml' ? 'XML pronto' : 'Codice suggerito'}
        </div>
      </div>
      <Body g={g} size={34} gap={56}>
        {s.body}
      </Body>
    </Column>
  );
};

export const Checklist: React.FC<Props<'checklist'>> = ({ s, g }) => {
  if (s.kind === 'cover') {
    return (
      <Column top={330}>
        <Title title={s.title} highlight={s.highlight} g={g} size={104} />
      </Column>
    );
  }
  if (s.kind === 'point') {
    return (
      <Column top={110}>
        <div
          data-fit="n"
          style={{
            marginLeft: -8,
            ...font.title,
            fontWeight: 700,
            fontSize: 220,
            letterSpacing: '-0.05em',
            lineHeight: 1,
            paddingRight: 16,
            ...gradientText(s.bg),
          }}
        >
          {s.n}
        </div>
        <Rule g={g} gap={40} />
        <div style={{ marginTop: 50 }}>
          <Title title={s.title} g={g} size={80} />
        </div>
        <Body g={g} gap={50}>
          {s.body}
        </Body>
      </Column>
    );
  }
  if (s.kind === 'cta') {
    return (
      <Column top={300}>
        <Title title={s.title} highlight={s.highlight} g={g} size={96} />
        <Body g={g} size={40} gap={60}>
          {s.body}
        </Body>
      </Column>
    );
  }
  return (
    <Column top={120}>
      <Title title={s.title} highlight={s.highlight} g={g} size={84} />
      <div style={{ marginTop: 100, width: '100%' }}>
        {s.items.map((item, i) => (
          <div
            key={item}
            data-fit="items"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 36,
              padding: '38px 0',
              borderTop: `1.5px solid ${g.rule}`,
              borderBottom: i === s.items.length - 1 ? `1.5px solid ${g.rule}` : undefined,
            }}
          >
            <div
              style={{
                width: 56,
                height: 56,
                borderRadius: 12,
                border: `3px solid ${g.accent}`,
                flex: 'none',
              }}
            />
            <div style={{ ...font.text, fontWeight: 500, fontSize: 40, color: g.text }}>{item}</div>
          </div>
        ))}
      </div>
    </Column>
  );
};
