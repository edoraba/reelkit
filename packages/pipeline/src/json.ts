import { writeFileSync } from 'node:fs';

/** printWidth of .prettierrc: the pipeline writes JSON the way `pnpm format` prints it. */
const WIDTH = 100;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Columns a string takes (one per code point: the content is Latin text). */
const cols = (s: string) => [...s].length;

/** An array or a value on one line, or null when it holds an object that must stay expanded. */
function flat(v: unknown): string | null {
  if (Array.isArray(v)) {
    const items = v.map(flat);
    return items.some((x) => x === null) ? null : `[${items.join(', ')}]`;
  }
  if (isObject(v)) return Object.keys(v).length === 0 ? '{}' : null;
  return JSON.stringify(v);
}

/**
 * `v` printed at `indent`, starting at column `used` of its line, with `tail` characters (a
 * comma) after it on the same line. Objects are always expanded (Prettier keeps an object
 * expanded when its source breaks after the brace); an array stays on one line when it fits,
 * an array of numbers is packed line by line, any other array takes a line per item.
 */
function print(v: unknown, indent: string, used: number, tail: number): string {
  const inner = indent + '  ';
  if (isObject(v)) {
    const keys = Object.keys(v).filter((k) => v[k] !== undefined);
    if (keys.length === 0) return '{}';
    const lines = keys.map((k, i) => {
      const head = `${inner}${JSON.stringify(k)}: `;
      const last = i === keys.length - 1;
      return head + print(v[k], inner, cols(head), last ? 0 : 1) + (last ? '' : ',');
    });
    return `{\n${lines.join('\n')}\n${indent}}`;
  }
  if (!Array.isArray(v)) return JSON.stringify(v);
  if (v.length === 0) return '[]';
  // Prettier breaks a list of lists (a matrix) even when it fits.
  const matrix = v.length > 1 && v.every((x) => Array.isArray(x) && x.length > 1);
  const one = matrix ? null : flat(v);
  if (one !== null && used + cols(one) + tail <= WIDTH) return one;
  if (v.every((x) => typeof x === 'number')) {
    const rows: string[] = [];
    let row = '';
    for (const n of v.map(String)) {
      const next = row ? `${row}, ${n}` : n;
      if (row && cols(inner) + cols(next) + 1 > WIDTH) {
        rows.push(row);
        row = n;
      } else row = next;
    }
    rows.push(row);
    return `[\n${rows.map((r) => inner + r).join(',\n')}\n${indent}]`;
  }
  const items = v.map((x, i) => inner + print(x, inner, cols(inner), i === v.length - 1 ? 0 : 1));
  return `[\n${items.join(',\n')}\n${indent}]`;
}

/** JSON as Prettier prints it with the repository's settings, ending with a newline. */
export function formatJson(value: unknown): string {
  return print(value, '', 0, 0) + '\n';
}

/** Writes `value` to `file` as formatJson prints it. */
export function writeJson(file: string, value: unknown): void {
  writeFileSync(file, formatJson(value));
}
