/**
 * The sober LinkedIn system (D-056, D-057, guidelines/brand.md "LinkedIn"): the tones its four
 * grounds add to the app tokens, the faint texture behind the content, and the shadows that give
 * documents and the app some depth. Approved on the LinkedIn lab; the `LinkedInPost`
 * composition reads them from here.
 */
export const linkedinTones = {
  /** Quiet text and rules on the ink-blue ground. */
  inkQuiet: 'oklch(90% 0.04 262.87)',
  inkRule: 'oklch(68% 0.16 262.87)',
  /** Quiet text and rules on the navy ground. */
  navyQuiet: 'oklch(82% 0.03 266)',
  navyRule: 'oklch(40% 0.09 266)',
  /** The ledger grid, on dark and light grounds (6 to 7% opacity). */
  gridOnDark: 'oklch(100% 0 0 / 0.07)',
  gridOnLight: 'oklch(21% 0.002 262.87 / 0.06)',
  /** The logo mark as a supergraphic, on dark and light grounds (5 to 6% opacity). */
  markOnDark: 'oklch(100% 0 0 / 0.06)',
  markOnLight: 'oklch(52.82% 0.2628 262.87 / 0.05)',
  /** The invoice amount's part of the split bar, on a dark ground. */
  barOnDark: 'oklch(100% 0 0 / 0.22)',
  /** The window behind the app panel. */
  windowFill: 'oklch(100% 0 0 / 0.16)',
  windowLine: 'oklch(100% 0 0 / 0.3)',
  /**
   * Pure white, the base of the light tints of the framed invoice line and the verdicts
   * (`color-mix` in oklch): without a hue of its own it keeps the tone's hue, where the app's
   * `sheetWhite` (hue 262.87) would turn a red or green tint toward blue.
   */
  tintBase: 'white',
} as const;

/** Shadows (CSS box-shadow) of the LinkedIn pictures. */
export const linkedinShadows = {
  /** The month's other invoices stacked under a document. */
  stacked: '0 8px 24px rgba(16,24,40,.08)',
  /** An invoice drawn as a document. */
  document: '0 2px 4px rgba(16,24,40,.06), 0 18px 48px rgba(16,24,40,.12)',
  /** The note under an invoice. */
  note: '0 10px 30px rgba(16,24,40,.10)',
  /** A column of the comparison. */
  card: '0 2px 4px rgba(16,24,40,.05), 0 16px 40px rgba(16,24,40,.08)',
  /** The app panel, and the state chip floating out of it. */
  panel: '0 30px 70px rgba(0,0,0,.30)',
  chip: '0 14px 34px rgba(0,0,0,.22)',
} as const;
