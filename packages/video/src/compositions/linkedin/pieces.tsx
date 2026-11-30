import { refattura } from '@reelkit/brand';
import type { LinkedInBg, LinkedInBrand } from '@reelkit/schema';
import { Img, staticFile } from 'remotion';
import { siFigma, siGoogle, siMeta, siNotion, siStripe, type SimpleIcon } from 'simple-icons';
import { LogoMark } from '../../brand/LogoMark';
import { balance, dark, font, FOOTER_TOP, H, M, STYLE, TW, W, type Ground } from './ground';

/** The pieces every LinkedIn template is built from (the LinkedIn lab, D-056). */

const ICONS: Record<NonNullable<LinkedInBrand['icon']>, SimpleIcon> = {
  meta: siMeta,
  figma: siFigma,
  google: siGoogle,
  stripe: siStripe,
  notion: siNotion,
};

/** A short name stays whole (AWS); a longer one becomes its first letter (OpenAI: O). */
const initials = (name: string) => (name.length <= 3 ? name : name[0]!.toUpperCase());

/**
 * A supplier's mark: its logo from Simple Icons in its own color on a white tile, or its name
 * on a plain tile when Simple Icons has no logo for it. Never a redrawn logo.
 */
export const BrandTile: React.FC<{ brand: LinkedInBrand; size: number }> = ({ brand, size }) => {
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
export const Backdrop: React.FC<{ bg: LinkedInBg }> = ({ bg }) => {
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

/** The column every image is laid out in, from `top` down. */
export const Column: React.FC<{ top: number; children: React.ReactNode }> = ({ top, children }) => (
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
export const Title: React.FC<{ title: string; highlight?: string; g: Ground; size: number }> = ({
  title,
  highlight,
  g,
  size,
}) => {
  const at = highlight ? title.indexOf(highlight) : -1;
  const parts =
    at < 0 ? [title] : [title.slice(0, at), highlight!, title.slice(at + highlight!.length)];
  return (
    <div
      data-fit="title"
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

export const Body: React.FC<{
  g: Ground;
  size?: number;
  gap: number;
  field?: string;
  children: React.ReactNode;
}> = ({ g, size = 38, gap, field = 'body', children }) => (
  <div
    data-fit={field}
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

export const Rule: React.FC<{
  g: Ground;
  gap: number;
  w?: number | string;
  h?: number;
  color?: string;
}> = ({ g, gap, w = '100%', h = 1.5, color }) => (
  <div style={{ marginTop: gap, width: w, height: h, background: color ?? g.rule }} />
);

/** The real logo bottom left: the logotype on light grounds, the whole mark in white on dark. */
export const Footer: React.FC<{ bg: LinkedInBg; g: Ground; folio?: string }> = ({
  bg,
  g,
  folio,
}) => (
  <>
    <div
      style={{
        position: 'absolute',
        left: M,
        right: M,
        top: FOOTER_TOP,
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
