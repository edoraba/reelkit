/**
 * Reads the advance widths of the headline font (D-024, D-037) once and writes them to
 * src/glyph-widths.json, so the video and the checks measure a word the same way without
 * loading the font files (the checks run in Node, where Remotion's fitText is not available).
 *   pnpm brand:glyphs
 * Sour Gummy at weight 800 for every character; the digits come from Shantell Sans at weight
 * 800, scaled to 90% as the `size-adjust` of the `Headline Digits` face.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as fontkit from 'fontkit';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..', '..');
const fonts = path.join(root, 'assets', 'fonts');
const OUT = path.join(here, '..', 'src', 'glyph-widths.json');

const SOUR = 'sourgummy/SourGummy-Variable.ttf';
const SHANTELL = 'shantellsans/ShantellSans-Variable.ttf';
const DIGITS_SCALE = 0.9;

function open(file: string): fontkit.Font {
  const font = fontkit.create(readFileSync(path.join(fonts, file))) as fontkit.Font;
  return font.getVariation({ wght: 800 });
}

function chars(): string[] {
  const out: string[] = [];
  for (let c = 0x20; c <= 0x7e; c++) out.push(String.fromCodePoint(c));
  for (let c = 0xa0; c <= 0xff; c++) out.push(String.fromCodePoint(c));
  return [...out, '€', '·', '‘', '’', '“', '”', '…', '–', '→', '•'];
}

/** Advance width in em of one character, through the font's layout (variations applied). */
function advance(font: fontkit.Font, ch: string): number | undefined {
  if (!font.hasGlyphForCodePoint(ch.codePointAt(0)!)) return undefined;
  return font.layout(ch).advanceWidth / font.unitsPerEm;
}

const sour = open(SOUR);
const shantell = open(SHANTELL);
const widths: Record<string, number> = {};
for (const ch of chars()) {
  const w = /[0-9]/.test(ch) ? (advance(shantell, ch) ?? 0) * DIGITS_SCALE : advance(sour, ch);
  if (w !== undefined) widths[ch] = Math.round(w * 10000) / 10000;
}
writeFileSync(
  OUT,
  JSON.stringify(
    {
      source: `${SOUR} wght 800, digits ${SHANTELL} wght 800 x ${DIGITS_SCALE}`,
      widths: Object.fromEntries(Object.entries(widths).sort(([a], [b]) => (a < b ? -1 : 1))),
    },
    null,
    2,
  ) + '\n',
);
console.log(`${Object.keys(widths).length} widths -> ${path.relative(root, OUT)}`);
