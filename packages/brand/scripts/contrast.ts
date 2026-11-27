/**
 * Prints the hex value of every token and checks WCAG contrast of each background pair.
 * Exit code 1 if a pair is below 4.5:1.
 *   pnpm brand:contrast
 */
import { clampChroma, formatHex, parse, wcagContrast } from 'culori';
import {
  backgrounds,
  paper,
  contrast,
  cutoutPalettes,
  layerColors,
  refattura,
  social,
  sceneLayouts,
  visibleOn,
  type CutoutPalette,
  type CutoutPaletteKey,
} from '../src/index';

const MIN = 4.5;

function hex(color: string): string {
  const parsed = parse(color);
  if (!parsed) throw new Error(`Cannot parse color ${color}`);
  return formatHex(clampChroma(parsed, 'oklch'));
}

console.log('\nTokens');
console.table(
  Object.fromEntries(
    Object.entries({ ...refattura, ...social }).map(([name, value]) => [
      name,
      { oklch: value, hex: hex(value) },
    ]),
  ),
);

let failures = 0;
const rows: Record<string, Record<string, string>> = {};
for (const [name, bg] of Object.entries(backgrounds)) {
  const text = wcagContrast(hex(bg.fill), hex(bg.text));
  const highlight = wcagContrast(hex(bg.highlightFill), hex(bg.highlightText));
  const mark = (ratio: number) => {
    if (ratio < MIN) failures++;
    return `${ratio.toFixed(2)}${ratio < MIN ? ' FAIL' : ''}`;
  };
  rows[name] = {
    fill: hex(bg.fill),
    'text on fill': mark(text),
    'highlight box': mark(highlight),
  };
}
console.log(`\nBackground pairs (min ${MIN}:1)`);
console.table(rows);

if (failures > 0) {
  console.error(`\n${failures} pair(s) below ${MIN}:1`);
  process.exit(1);
}

// ------------------------------------------------------------------ cut-paper palettes (D-025)
let paletteFailures = 0;
const paletteRows: Record<string, Record<string, string>> = {};
for (const p of cutoutPalettes as readonly CutoutPalette[]) {
  const text = wcagContrast(hex(p.bg), hex(p.text));
  const band = p.highlight.kind !== 'underline';
  const onBand = p.highlight.text ?? p.text;
  const mark = band
    ? wcagContrast(hex(p.highlight.color), hex(onBand))
    : wcagContrast(hex(p.bg), hex(p.highlight.color));
  // A marker covers only the lower half: the top of the letters sits on the background.
  if (p.highlight.kind === 'marker' && wcagContrast(hex(p.bg), hex(onBand)) < 3) paletteFailures++;
  const fmt = (ratio: number, min: number) => {
    if (ratio < min) paletteFailures++;
    return `${ratio.toFixed(2)}${ratio < min ? ' FAIL' : ''}`;
  };
  // Every motif color and the marker band must be visible on the background (D-026).
  const hidden = [...p.motifs, p.highlight.color, p.pen].filter((c) => !visibleOn(c, p.bg));
  // Mascot pieces sit on the white sheet or on the white sticker border.
  hidden.push(...[p.pen, p.roll, p.pill].filter((c) => !visibleOn(c, refattura.sheetWhite)));
  // Front motifs can cover the mascot: they must stand out from its white sheet (D-032).
  const layout = sceneLayouts[p.key as CutoutPaletteKey];
  hidden.push(
    ...layout.motifs
      .filter((m) => m.depth === 'front' && !visibleOn(p.motifs[m.color]!, refattura.sheetWhite))
      .map((m) => p.motifs[m.color]!),
  );
  if (hidden.length > 0) paletteFailures++;
  const weakest = Math.min(...p.motifs.map((c) => contrast(c, p.bg)));
  paletteRows[p.name] = {
    bg: hex(p.bg),
    'text on bg': fmt(text, MIN),
    // An underline only needs to be visible (3:1), a band carries text (4.5:1).
    highlight: `${p.highlight.kind} ${fmt(mark, band ? MIN : 3)}`,
    'weakest motif': weakest.toFixed(2),
    visibility: hidden.length > 0 ? `FAIL ${hidden.map(hex).join(' ')}` : 'ok',
  };
}
console.log('\nCut-paper palettes');
console.table(paletteRows);
if (paletteFailures > 0) {
  console.error(`\n${paletteFailures} palette pair(s) below the minimum`);
  process.exit(1);
}

// ------------------------------------------------------- giant word of the carousels (D-048)
const name = (c: string | undefined) =>
  c ? (Object.entries(paper).find(([, v]) => v === c)?.[0] ?? hex(c)) : '-';
const stack = (set: string[] | null) => (set ? set.map(name).join(' / ') : 'none');
let layerFailures = 0;
const layerRows: Record<string, Record<string, string>> = {};
for (const p of cutoutPalettes as readonly CutoutPalette[]) {
  const three = layerColors(p, 3);
  const two = layerColors(p, 2);
  const first = three ?? two;
  const second = first ? (layerColors(p, 3, [first[0]!]) ?? layerColors(p, 2, [first[0]!])) : null;
  if (!two) layerFailures++;
  layerRows[p.name] = {
    '3 layers': stack(three),
    '2 layers': two ? stack(two) : 'none FAIL',
    'cover pair, second word': stack(second),
  };
}
console.log('\nGiant word layers (front / middle / back)');
console.table(layerRows);
if (layerFailures > 0) {
  console.error(`\n${layerFailures} palette(s) without a 2-layer giant word`);
  process.exit(1);
}
