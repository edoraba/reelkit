import { linkedinTones, paper, refattura } from '@reelkit/brand';
import type { LinkedInBg } from '@reelkit/schema';

/**
 * The sober LinkedIn system (D-056, guidelines/brand.md "LinkedIn"), approved on the LinkedIn
 * lab: sizes, fonts, the four flat grounds and the few colors the templates share.
 */
export const LINKEDIN_POST = { width: 1080, height: 1350 } as const;

export const W = LINKEDIN_POST.width;
export const H = LINKEDIN_POST.height;
/** Side margin of every image. */
export const M = 96;
/** Width of the column every image is laid out in. */
export const TW = W - 2 * M;
/** Top of the thin rule above the footer: nothing of the content goes below it. */
export const FOOTER_TOP = H - 150;

export const font = {
  title: { fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 650 },
  text: { fontFamily: "'Inter', sans-serif", fontWeight: 450 },
  mono: { fontFamily: "'DM Mono', monospace", fontWeight: 500 },
} as const;

/** Lines of about the same length (CSS text-wrap: balance), for titles and short texts. */
export const balance = { textWrap: 'balance' } as React.CSSProperties;

export const STYLE = {
  /** Side of the ledger grid, px. */
  grid: 54,
  /** The logo mark as a supergraphic: scale of its 100 px box, its centre, its tilt. */
  mark: { scale: 9.5, x: W - 150, y: H - 260, rotate: -12 },
} as const;

/** A ground: background, text, quiet text, key-word pill, rule, accent. */
export interface Ground {
  bg: string;
  text: string;
  quiet: string;
  pill: string;
  pillText: string;
  rule: string;
  accent: string;
}

export const GROUND: Record<LinkedInBg, Ground> = {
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
    quiet: linkedinTones.inkQuiet,
    pill: refattura.sheetWhite,
    pillText: refattura.inkBlue,
    rule: linkedinTones.inkRule,
    accent: refattura.sheetWhite,
  },
  navy: {
    bg: paper.navy,
    text: refattura.sheetWhite,
    quiet: linkedinTones.navyQuiet,
    pill: paper.sky,
    pillText: paper.navy,
    rule: linkedinTones.navyRule,
    accent: paper.sky,
  },
};

export const dark = (bg: LinkedInBg) => bg === 'ink' || bg === 'navy';

/** Green for "fine as it is", red for "needs an autofattura", ink blue for a code (neutral). */
export const toneColor = (tone?: 'ok' | 'no' | 'code') =>
  tone === 'no' ? refattura.stampRed : tone === 'code' ? refattura.inkBlue : refattura.stampGreen;

/** Text filled with a brand gradient: ink blue to violet on light grounds, white to sky on dark. */
export const gradientText = (bg: LinkedInBg): React.CSSProperties => ({
  backgroundImage: dark(bg)
    ? `linear-gradient(160deg, ${refattura.sheetWhite} 30%, ${paper.sky})`
    : `linear-gradient(160deg, ${refattura.inkBlue} 35%, ${paper.violet})`,
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
});
