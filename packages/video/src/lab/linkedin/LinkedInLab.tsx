import { paper, refattura } from '@reelkit/brand';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { siFigma, siGoogle, siMeta, type SimpleIcon } from 'simple-icons';
import { CANVAS } from '../../app-ui/canvas';
import { Review } from '../../app-ui/screens/Review';
import { Xml } from '../../app-ui/screens/Xml';
import { LogoMark } from '../../brand/LogoMark';
import content from './content.json';

/**
 * LinkedIn creative lab (2026-11-30). Edoardo on the first, cut-paper round: the images must be
 * "MOLTO più serie. Serie, pulite, curate", like the creatives LinkedIn's B2B brands use; on the
 * second: "fin troppo puliti", then no gradient in the background, no italic, balanced lines,
 * the white logo all white, more images (infographics, charts, the suppliers' logos). So: flat
 * brand grounds with a faint ledger grid and the logo mark as a supergraphic, the Refattura
 * site's type (Bricolage Grotesque for titles, Inter for text, DM Mono for codes and data), the
 * key words on a flat brand-color pill, gradient only in the big numbers, documents and the app
 * drawn crisp with some depth, small charts and timelines from facts already sourced, and the
 * suppliers' logos where Simple Icons (CC0) has them (Meta, Figma, Google), their names on a
 * plain badge otherwise (AWS, OpenAI and Microsoft asked Simple Icons to remove theirs).
 * Six templates (Il numero, La regola, Il caso, Il confronto, Il prodotto, La checklist), each
 * for the two audiences, at 1080x1350 (4:5, the tallest image the LinkedIn feed shows). Each
 * image is a column laid out from the top. One still per frame, in the order of content.json.
 *   pnpm render:linkedin  ->  packages/video/out/lab/linkedin/
 */
export const LINKEDIN_LAB = { width: 1080, height: 1350 } as const;

const W = LINKEDIN_LAB.width;
const H = LINKEDIN_LAB.height;
const M = 96;
const TW = W - 2 * M;

const font = {
  title: { fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 650 },
  text: { fontFamily: "'Inter', sans-serif", fontWeight: 450 },
  mono: { fontFamily: "'DM Mono', monospace", fontWeight: 500 },
} as const;

/** Lines of about the same length (CSS text-wrap: balance), for titles and short texts. */
const balance = { textWrap: 'balance' } as React.CSSProperties;

type Bg = 'light' | 'grey' | 'ink' | 'navy';

const STYLE = {
  /** Side of the ledger grid, px. */
  grid: 54,
  /** The logo mark as a supergraphic: scale of its 100 px box, its centre, its tilt. */
  mark: { scale: 9.5, x: W - 150, y: H - 260, rotate: -12 },
} as const;

/** The four grounds: background, text, quiet text, key-word pill, rule, accent. */
const GROUND: Record<
  Bg,
  {
    bg: string;
    text: string;
    quiet: string;
    pill: string;
    pillText: string;
    rule: string;
    accent: string;
  }
> = {
  light: {
    bg: refattura.paperCool,
    text: refattura.graphite,
    quiet: refattura.pencil,
    pill: refattura.inkBlue,
    pillText: refattura.sheetWhite,
    rule: refattura.fieldRule,
    accent: refattura.inkBlue,
  },
  grey: {
    bg: refattura.sheetGrey,
    text: refattura.graphite,
    quiet: refattura.pencil,
    pill: refattura.inkBlue,
    pillText: refattura.sheetWhite,
    rule: refattura.fieldRule,
    accent: refattura.inkBlue,
  },
  ink: {
    bg: refattura.inkBlue,
    text: refattura.sheetWhite,
    quiet: 'oklch(90% 0.04 262.87)',
    pill: refattura.sheetWhite,
    pillText: refattura.inkBlue,
    rule: 'oklch(68% 0.16 262.87)',
    accent: refattura.sheetWhite,
  },
  navy: {
    bg: paper.navy,
    text: refattura.sheetWhite,
    quiet: 'oklch(82% 0.03 266)',
    pill: paper.sky,
    pillText: paper.navy,
    rule: 'oklch(40% 0.09 266)',
    accent: paper.sky,
  },
};

type G = (typeof GROUND)[Bg];
const dark = (bg: Bg) => bg === 'ink' || bg === 'navy';
/** Green for "fine as it is", red for "needs an autofattura", ink blue for a code (neutral). */
const toneColor = (tone?: 'ok' | 'no' | 'code') =>
  tone === 'no' ? refattura.stampRed : tone === 'code' ? refattura.inkBlue : refattura.stampGreen;

/** Text filled with a brand gradient: ink blue to violet on light grounds, white to sky on dark. */
const gradientText = (bg: Bg): React.CSSProperties => ({
  backgroundImage: dark(bg)
    ? `linear-gradient(160deg, ${refattura.sheetWhite} 30%, ${paper.sky})`
    : `linear-gradient(160deg, ${refattura.inkBlue} 35%, ${paper.violet})`,
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
});

const ICONS: Record<string, SimpleIcon> = { meta: siMeta, figma: siFigma, google: siGoogle };

interface Brand {
  name: string;
  icon?: string;
}

/** A short name stays whole (AWS); a longer one becomes its first letter (OpenAI: O). */
const initials = (name: string) => (name.length <= 3 ? name : name[0]!.toUpperCase());

/**
 * A supplier's mark: its logo from Simple Icons in its own color on a white tile, or its name
 * on a plain tile when Simple Icons has no logo for it. Never a redrawn logo.
 */
const BrandTile: React.FC<{ brand: Brand; size: number }> = ({ brand, size }) => {
  const icon = brand.icon ? ICONS[brand.icon] : undefined;
  return (
    <div
      style={{
        width: size,
        height: size,
        flex: 'none',
        borderRadius: size * 0.24,
        background: refattura.sheetWhite,
        border: `1.5px solid ${refattura.ruleLine}`,
        display: 'grid',
        placeItems: 'center',
      }}
    >
      {icon ? (
        <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24">
          <path d={icon.path} fill={`#${icon.hex}`} />
        </svg>
      ) : (
        <span
          style={{
            ...font.title,
            fontWeight: 700,
            fontSize: size * (initials(brand.name).length > 1 ? 0.3 : 0.46),
            letterSpacing: '-0.02em',
            color: refattura.graphite,
          }}
        >
          {initials(brand.name)}
        </span>
      )}
    </div>
  );
};

/**
 * The ground under every image: a fine ledger grid fading from the top right and the logo mark
 * as a large, faint supergraphic cut by the bottom right. Flat grounds, no gradient (Edoardo:
 * "gradient nel titolo ok, ma nel bg no"). Quiet enough that the text reads first.
 */
const Backdrop: React.FC<{ bg: Bg }> = ({ bg }) => {
  const d = dark(bg);
  const line = d ? 'oklch(100% 0 0 / 0.07)' : 'oklch(21% 0.002 262.87 / 0.06)';
  const mark = d ? 'oklch(100% 0 0 / 0.06)' : 'oklch(52.82% 0.2628 262.87 / 0.05)';
  return (
    <>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `linear-gradient(${line} 1.5px, transparent 1.5px), linear-gradient(90deg, ${line} 1.5px, transparent 1.5px)`,
          backgroundSize: `${STYLE.grid}px ${STYLE.grid}px`,
          backgroundPosition: `${M}px ${M}px`,
          maskImage: 'radial-gradient(ellipse 75% 60% at 92% 0%, black 0%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 60% at 92% 0%, black 0%, transparent 100%)',
        }}
      />
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
        <LogoMark
          x={STYLE.mark.x}
          y={STYLE.mark.y}
          scale={STYLE.mark.scale}
          rotate={STYLE.mark.rotate}
          ring={mark}
          ink={mark}
        />
      </svg>
    </>
  );
};

interface Slide {
  bg: Bg;
  title?: string;
  highlight?: string;
  body?: string;
  caption?: string;
  big?: string;
  unit?: string;
  timeline?: { date: string; label: string }[];
  split?: { base: string; vat: string; share: number };
  rows?: [string, string][];
  chips?: Brand[];
  invoice?: {
    supplier: string;
    icon?: string;
    badge?: string;
    branch: string;
    number: string;
    date: string;
    amount: string;
    vat: string;
  };
  note?: string;
  tone?: 'ok' | 'no';
  /** Two columns: suppliers' logos (`brands`) or plain cases (`items`), each with a verdict. */
  columns?: {
    label: string;
    tone: 'ok' | 'no' | 'code';
    verdict: string;
    brands?: Brand[];
    items?: string[];
  }[];
  screen?: 'xml' | 'review';
  kind?: 'cover' | 'point' | 'cta' | 'card';
  n?: string;
  items?: string[];
}

interface Creative {
  id: string;
  template: 'numero' | 'regola' | 'caso' | 'confronto' | 'prodotto' | 'checklist';
  audience: 'commercialisti' | 'pmi';
  post: string;
  slides: Slide[];
}

export const LINKEDIN_CREATIVES = content.creatives as Creative[];

/** Every image of the lab in render order: frame n is LINKEDIN_FRAMES[n]. */
export const LINKEDIN_FRAMES = LINKEDIN_CREATIVES.flatMap((c) =>
  c.slides.map((s, i) => ({ creative: c, slide: s, index: i })),
);

type Frame = (typeof LINKEDIN_FRAMES)[number];

/** The column every image is laid out in, from `top` down. */
const Column: React.FC<{ top: number; children: React.ReactNode }> = ({ top, children }) => (
  <div
    style={{
      position: 'absolute',
      left: M,
      top,
      width: TW,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'flex-start',
    }}
  >
    {children}
  </div>
);

/** A title with its key words on a flat pill, kept on one line; lines balanced. */
const Title: React.FC<{ s: Slide; g: G; size: number }> = ({ s, g, size }) => {
  const title = s.title ?? '';
  const at = s.highlight ? title.indexOf(s.highlight) : -1;
  const parts =
    at < 0 ? [title] : [title.slice(0, at), s.highlight!, title.slice(at + s.highlight!.length)];
  return (
    <div
      style={{
        ...font.title,
        ...balance,
        fontSize: size,
        lineHeight: 1.1,
        letterSpacing: '-0.025em',
        color: g.text,
      }}
    >
      {parts.map((p, i) =>
        i === 1 ? (
          <span
            key={i}
            style={{
              background: g.pill,
              color: g.pillText,
              padding: '0 0.14em',
              borderRadius: '0.14em',
              whiteSpace: 'nowrap',
            }}
          >
            {p}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </div>
  );
};

const Body: React.FC<{ g: G; size?: number; gap: number; children: React.ReactNode }> = ({
  g,
  size = 38,
  gap,
  children,
}) => (
  <div
    style={{
      marginTop: gap,
      ...font.text,
      ...balance,
      fontSize: size,
      lineHeight: 1.42,
      color: g.quiet,
    }}
  >
    {children}
  </div>
);

const Rule: React.FC<{ g: G; gap: number; w?: number | string; h?: number; color?: string }> = ({
  g,
  gap,
  w = '100%',
  h = 1.5,
  color,
}) => <div style={{ marginTop: gap, width: w, height: h, background: color ?? g.rule }} />;

/** The real logo bottom left: the logotype on light grounds, the whole mark in white on dark. */
const Footer: React.FC<{ bg: Bg; g: G; folio?: string }> = ({ bg, g, folio }) => (
  <>
    <div
      style={{
        position: 'absolute',
        left: M,
        right: M,
        top: H - 150,
        height: 1.5,
        background: g.rule,
      }}
    />
    {dark(bg) ? (
      <>
        <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
          <LogoMark
            x={M + 16}
            y={H - 82}
            scale={0.42}
            ring={refattura.sheetWhite}
            ink={refattura.sheetWhite}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            left: M + 62,
            top: H - 104,
            ...font.title,
            fontSize: 36,
            letterSpacing: '-0.02em',
            color: g.text,
          }}
        >
          Refattura
        </div>
      </>
    ) : (
      <Img
        src={staticFile('brand/logotype.svg')}
        style={{
          position: 'absolute',
          left: M,
          top: H - 108,
          width: 230,
          height: (230 * 133) / 702,
        }}
      />
    )}
    <div
      style={{
        position: 'absolute',
        right: M,
        top: H - 98,
        ...font.mono,
        fontSize: 26,
        letterSpacing: '0.04em',
        color: g.quiet,
      }}
    >
      {folio ?? 'refattura.it'}
    </div>
  </>
);

/** Two dates on a line, from the first to the deadline. */
const Timeline: React.FC<{ s: Slide; g: G }> = ({ s, g }) => {
  const [a, b] = s.timeline!;
  const point = (p: { date: string; label: string }, end: boolean) => (
    <div style={{ width: '46%', textAlign: end ? 'right' : 'left' }}>
      <div style={{ ...font.title, fontSize: 46, letterSpacing: '-0.02em', color: g.text }}>
        {p.date}
      </div>
      <div style={{ ...font.text, fontSize: 30, color: g.quiet, marginTop: 6 }}>{p.label}</div>
    </div>
  );
  return (
    <div style={{ marginTop: 70, width: '100%' }}>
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
        {point(a!, false)}
        {point(b!, true)}
      </div>
    </div>
  );
};

/** The invoice amount and the VAT to add, as one bar in two parts. */
const SplitBar: React.FC<{ s: Slide; g: G }> = ({ s, g }) => {
  const sp = s.split!;
  const label = (k: string, v: string, end = false) => (
    <div style={{ textAlign: end ? 'right' : 'left' }}>
      <div style={{ ...font.text, fontSize: 28, color: g.quiet }}>{k}</div>
      <div style={{ ...font.mono, fontSize: 40, color: g.text, marginTop: 4 }}>{v}</div>
    </div>
  );
  return (
    <div style={{ marginTop: 70, width: '100%' }}>
      <div style={{ display: 'flex', height: 64, borderRadius: 14, overflow: 'hidden' }}>
        <div style={{ flex: 1 - sp.share, background: 'oklch(100% 0 0 / 0.22)' }} />
        <div style={{ flex: sp.share, background: refattura.sheetWhite }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22 }}>
        {label('Fattura del fornitore', sp.base)}
        {label('IVA 22% che aggiungi', sp.vat, true)}
      </div>
    </div>
  );
};

const Numero: React.FC<{ s: Slide; g: G }> = ({ s, g }) => (
  <Column top={120}>
    <Title s={s} g={g} size={64} />
    <div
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
    {s.timeline && <Timeline s={s} g={g} />}
    {s.split && <SplitBar s={s} g={g} />}
    {s.caption && (
      <Body g={g} size={28} gap={50}>
        {s.caption}
      </Body>
    )}
  </Column>
);

const Regola: React.FC<{ s: Slide; g: G }> = ({ s, g }) => (
  <Column top={120}>
    <Title s={s} g={g} size={74} />
    {s.rows && (
      <div style={{ marginTop: 90, width: '100%' }}>
        {s.rows.map(([code, text], i) => (
          <div
            key={code}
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
    {s.chips && (
      <>
        <Body g={g} gap={80}>
          {s.body}
        </Body>
        <div style={{ marginTop: 50, display: 'flex', flexDirection: 'column', gap: 22 }}>
          {s.chips.map((c) => (
            <div key={c.name} style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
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
const Caso: React.FC<{ s: Slide; g: G }> = ({ s, g }) => {
  const inv = s.invoice!;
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
        background: framed ? `color-mix(in oklch, ${mark} 8%, white)` : undefined,
      }}
    >
      <span style={{ ...font.mono, fontSize: 26, color: refattura.pencil }}>{label}</span>
      <span style={{ ...font.mono, fontSize: 32, color: refattura.graphite }}>{value}</span>
    </div>
  );
  return (
    <Column top={120}>
      <Title s={s} g={g} size={66} />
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
              boxShadow: '0 8px 24px rgba(16,24,40,.08)',
              transform: `translate(${n * 22}px, ${-n * 22}px) rotate(${n * 1.6}deg)`,
              opacity: 1 - n * 0.25,
            }}
          />
        ))}
        <div
          style={{
            position: 'relative',
            background: refattura.sheetWhite,
            borderRadius: 16,
            boxShadow: '0 2px 4px rgba(16,24,40,.06), 0 18px 48px rgba(16,24,40,.12)',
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
            boxShadow: '0 10px 30px rgba(16,24,40,.10)',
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

/** Two columns of suppliers' logos: with Italian VAT on the invoice, and without. */
const Confronto: React.FC<{ s: Slide; g: G }> = ({ s, g }) => (
  <Column top={120}>
    <Title s={s} g={g} size={76} />
    <div style={{ marginTop: 90, width: '100%', display: 'flex', gap: 28 }}>
      {s.columns?.map((c) => {
        const mark = toneColor(c.tone);
        return (
          <div
            key={c.label}
            style={{
              flex: 1,
              background: refattura.sheetWhite,
              borderRadius: 20,
              boxShadow: '0 2px 4px rgba(16,24,40,.05), 0 16px 40px rgba(16,24,40,.08)',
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
                  c.tone === 'code' ? refattura.inkBlue : `color-mix(in oklch, ${mark} 9%, white)`,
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
const Prodotto: React.FC<{ s: Slide; g: G }> = ({ s, g }) => {
  const k = TW / CANVAS.w;
  return (
    <Column top={120}>
      <Title s={s} g={g} size={72} />
      <div style={{ marginTop: 90, width: TW, height: CANVAS.h * k, position: 'relative' }}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: 'translate(36px, -36px)',
            borderRadius: 22,
            background: 'oklch(100% 0 0 / 0.16)',
            border: '1.5px solid oklch(100% 0 0 / 0.3)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: refattura.sheetWhite,
            borderRadius: 22,
            overflow: 'hidden',
            boxShadow: '0 30px 70px rgba(0,0,0,.30)',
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
            boxShadow: '0 14px 34px rgba(0,0,0,.22)',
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

const Checklist: React.FC<{ f: Frame; g: G }> = ({ f, g }) => {
  const s = f.slide;
  if (s.kind === 'cover') {
    return (
      <Column top={330}>
        <Title s={s} g={g} size={104} />
      </Column>
    );
  }
  if (s.kind === 'point') {
    return (
      <Column top={110}>
        <div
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
          <Title s={s} g={g} size={80} />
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
        <Title s={s} g={g} size={96} />
        <Body g={g} size={40} gap={60}>
          {s.body}
        </Body>
      </Column>
    );
  }
  return (
    <Column top={120}>
      <Title s={s} g={g} size={84} />
      <div style={{ marginTop: 100, width: '100%' }}>
        {s.items?.map((item, i) => (
          <div
            key={item}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 36,
              padding: '38px 0',
              borderTop: `1.5px solid ${g.rule}`,
              borderBottom: i === (s.items?.length ?? 0) - 1 ? `1.5px solid ${g.rule}` : undefined,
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

export const LinkedInLab: React.FC = () => {
  const frame = useCurrentFrame();
  const f = LINKEDIN_FRAMES[Math.min(frame, LINKEDIN_FRAMES.length - 1)]!;
  const s = f.slide;
  const g = GROUND[s.bg];
  const total = f.creative.slides.length;
  const body = (() => {
    switch (f.creative.template) {
      case 'numero':
        return <Numero s={s} g={g} />;
      case 'regola':
        return <Regola s={s} g={g} />;
      case 'caso':
        return <Caso s={s} g={g} />;
      case 'confronto':
        return <Confronto s={s} g={g} />;
      case 'prodotto':
        return <Prodotto s={s} g={g} />;
      default:
        return <Checklist f={f} g={g} />;
    }
  })();
  return (
    <AbsoluteFill style={{ background: g.bg }}>
      <Backdrop bg={s.bg} />
      {body}
      <Footer bg={s.bg} g={g} folio={total > 1 ? `${f.index + 1} / ${total}` : undefined} />
    </AbsoluteFill>
  );
};
