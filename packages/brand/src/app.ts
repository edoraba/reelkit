/**
 * The Refattura web app, as rebuilt in the product scene (D-038): tokens copied from
 * `refattura/DESIGN.md` and `src/app/globals.css` at commit 0e9a7b0c (read-only source).
 * The app is always light. Recopy when Refattura changes its look.
 */
export const refatturaApp = {
  color: {
    primary: 'oklch(52.82% 0.2628 262.87)',
    primaryForeground: 'oklch(99.11% 0 0)',
    background: 'oklch(97.02% 0.002 262.87)',
    card: 'oklch(100% 0.001 262.87)',
    foreground: 'oklch(21.03% 0.002 262.87)',
    secondary: 'oklch(94% 0.002 262.87)',
    muted: 'oklch(95.24% 0.0016 262.87)',
    /** "pencil": labels and secondary text. */
    mutedForeground: 'oklch(51% 0.004 262.87)',
    border: 'oklch(90% 0.002 262.87)',
    input: 'oklch(85.5% 0.004 262.87)',
    success: 'oklch(49% 0.14 151.89)',
    warning: 'oklch(52% 0.12 70)',
    danger: 'oklch(53% 0.205 26.82)',
  },
  /** px: base 4, cards and fields 8, buttons 12, chips full. */
  radius: { base: 4, card: 8, button: 12 },
  button: { height: 36 },
  badge: { height: 20, fontSize: 12, tint: 15 },
  sidebar: { width: 240, top: 64 },
  header: { height: 64 },
  /** Families: titles in Bricolage Grotesque 700, everything else Inter, codes DM Mono. */
  font: {
    title: "'Bricolage Grotesque', sans-serif",
    text: "'Inter', sans-serif",
    mono: "'DM Mono', monospace",
  },
} as const;

export type AppTone = 'grey' | 'blue' | 'green' | 'amber' | 'red';

/** Text color of a tone (badges: the same color at 15% as background). */
export function toneColor(tone: AppTone): string {
  const c = refatturaApp.color;
  return {
    grey: c.mutedForeground,
    blue: c.primary,
    green: c.success,
    amber: c.warning,
    red: c.danger,
  }[tone];
}
