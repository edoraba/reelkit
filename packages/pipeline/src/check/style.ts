/**
 * Phrasings that read as generated (D-035, "Writing like a person"): the Italian rules of the
 * Redo Content style check (`redergo-hub/apps/api/src/modules/content/checks/ai-style.ts`,
 * read-only source, calibrated 2026-11-16, recalibrated every six months: keep in step),
 * adapted to reels. Redo scores long texts; a reel is short, so here every occurrence is a
 * finding with its sentence, and the post check decides errors and warnings.
 */

export type StyleRule =
  | 'contrast'
  | 'stock'
  | 'intensifier'
  | 'lexicon'
  | 'connective'
  | 'colon'
  | 'punch'
  | 'triad'
  | 'question'
  | 'uniform'
  | 'hype';

export interface StyleHit {
  rule: StyleRule;
  /** The sentence or the matched words. */
  text: string;
  /** Where the text comes from: "beat b03", "caption". */
  where: string;
}

export interface StyleBlock {
  where: string;
  text: string;
  /** Rules that do not apply to this block (the A or B question, the CTA). */
  allow?: StyleRule[];
}

/** Rules that make a post fail; the others are warnings. */
export const STYLE_ERRORS: readonly StyleRule[] = ['contrast', 'stock', 'intensifier', 'hype'];

const LETTER = '\\p{L}\\p{N}';
/* `\b` in JavaScript only knows unaccented letters: "non è X: è Y" would never match. This is a
   real word boundary (same as Redo). */
const BOUNDARY = `(?:(?<=[${LETTER}])(?![${LETTER}])|(?<![${LETTER}])(?=[${LETTER}]))`;
const rx = (source: string, flags = 'giu') => new RegExp(source.replaceAll('\\b', BOUNDARY), flags);
const anyOf = (words: string[]) => rx(`\\b(?:${words.join('|')})\\b`);

const words = (text: string): string[] => text.match(/[\p{L}\p{N}']+/gu) ?? [];
const sentences = (text: string): string[] =>
  text
    .split(/(?<=[.!?…])\s+(?=[\p{Lu}«"“])/u)
    .map((s) => s.trim())
    .filter(Boolean);

interface Rule {
  rule: StyleRule;
  /** Only in blocks of 12 words or more (Redo: short lists use triads naturally). */
  longOnly?: boolean;
  pattern?: RegExp;
  sentence?: (s: string) => boolean;
}

const RULES: Rule[] = [
  {
    rule: 'contrast',
    pattern: rx(
      "\\bnon (?:è|sono|era|erano|serve|basta|vuol dire|significa|si tratta di|c'è|conta|è solo|è soltanto)\\b[^.;!?]{0,90}?[:;,] (?:ma |è |sono |significa |vuol dire |conta |serve |basta |si tratta )" +
        '|\\bnon solo\\b[^.;!?]{0,90}\\bma anche\\b' +
        '|\\bnon è così\\.' +
        '|\\bnon (?:è|sono) (?:un|una|uno)\\b[^.;!?]{0,60}?[:,] (?:è|sono) (?:un|una|uno)\\b' +
        '|\\bpiù che\\b[^.;!?]{0,60}?, (?:è|sono)\\b',
    ),
  },
  {
    rule: 'colon',
    sentence: (s) => {
      const i = s.search(/\p{L}: \p{Ll}/u);
      return i >= 0 && words(s.slice(0, i + 1)).length >= 3 && words(s).length >= 6;
    },
  },
  {
    rule: 'punch',
    // Reels: informative short sentences carry a number ("Esempio: 120 euro.") and pass.
    sentence: (s) => {
      const n = words(s).length;
      return (
        n > 0 &&
        n <= 4 &&
        /[.!]$/.test(s) &&
        !/^[«"“]/.test(s) &&
        !/\d/.test(s) &&
        !/^(?:Sì|No)(?!\p{L})/u.test(s)
      );
    },
  },
  {
    rule: 'stock',
    pattern: anyOf([
      'vale la pena',
      'il punto è',
      'la verità è',
      'ecco perché',
      'ecco cosa',
      'ecco come',
      'in sintesi',
      'in breve',
      'in poche parole',
      'detto questo',
      'va detto',
      'è importante (?:sottolineare|ricordare|sapere|notare)',
      'non è un caso',
      'fa la differenza',
      'in altre parole',
      'la buona notizia',
      'la differenza è',
      'la cosa (?:più )?importante',
      'una cosa sola',
      'due cose',
      'tre cose',
      'passo (?:per|dopo) passo',
      'a conti fatti',
      'in definitiva',
      'in conclusione',
      'senza dubbio',
      'il risultato\\?',
      'il segreto',
      'la chiave',
      'il bello è',
      'il problema è',
      'la domanda (?:vera|giusta) è',
    ]),
  },
  {
    rule: 'intensifier',
    pattern: anyOf([
      'davvero',
      'veramente',
      'assolutamente',
      'decisamente',
      'profondamente',
      'incredibilmente',
    ]),
  },
  {
    rule: 'lexicon',
    pattern: anyOf([
      'inoltre',
      'tuttavia',
      'determinazione',
      'dedizione',
      'mira(?:no)? a',
      'importanza',
      'crescente',
      'coinvolgent[ei]',
      'costruttiv[oaie]',
      'nel frattempo',
      'esplorare',
      'significativ[oaie]',
      'fondamental[ei]',
      'rigoros[oaie]',
      'trasparenza',
      'durat(?:uro|ura|uri|ure)',
      'approcci?o?',
      'innovazione',
      'sottolinea(?:re|no)?',
      'evidenzia(?:re|no)?',
      'garantire',
      'valorizzare',
      'autentic[oaie]',
      'sostenibil[ei]',
      'sfid[ae]',
      'panorama',
      'crucial[ei]',
      'resilienza',
      'riveste un ruolo',
      'in continua evoluzione',
      'un altro aspetto da considerare',
      'va notato che',
      'a 360 gradi',
      'in un mondo in cui',
      'di fondamentale importanza',
      'ruolo chiave',
    ]),
  },
  {
    rule: 'connective',
    sentence: (s) =>
      /^(?:Inoltre|Tuttavia|Pertanto|In ogni caso|In conclusione|Di conseguenza|Nel frattempo|In questo modo|In particolare|Allo stesso modo|Infine|In sintesi|Ad esempio|Per questo motivo)(?!\p{L})/u.test(
        s,
      ),
  },
  {
    rule: 'triad',
    longOnly: true,
    pattern: rx(
      "\\b[\\p{L}']+(?: [\\p{L}']+){0,2}, [\\p{L}']+(?: [\\p{L}']+){0,2},? (?:e|o|né) [\\p{L}']+",
    ),
  },
  {
    rule: 'question',
    // Digits allowed (not in Redo), so "Il TD17? Lo fai tu." is caught. No `i` flag: with it
    // \p{Lu} also matches lowercase letters, and "...va bene? forse" would count as answered.
    pattern: rx("(?:^|[.!?] )[\\p{Lu}][\\p{L}\\p{N}' ]{0,30}\\? (?:\\p{Lu}|Sì|No)", 'gu'),
  },
  {
    // Hype of "Selling without overselling" (D-035), not in Redo.
    rule: 'hype',
    pattern: rx(
      '\\b(?:rivoluzionari[oaie]|incredibil[ei]|il migliore|la migliore|i migliori|magi(?:a|co|ca)|zero stress|in un (?:click|clic))\\b|100 ?%',
    ),
  },
];

/** Every phrasing of the rules above in the blocks, with the sentence it sits in. */
export function styleHits(blocks: readonly StyleBlock[]): StyleHit[] {
  const hits: StyleHit[] = [];
  for (const block of blocks) {
    const text = block.text.trim();
    if (!text) continue;
    for (const r of RULES) {
      if (block.allow?.includes(r.rule)) continue;
      if (r.longOnly && words(text).length < 12) continue;
      if (r.pattern) {
        for (const m of text.matchAll(r.pattern)) {
          hits.push({ rule: r.rule, text: m[0].trim(), where: block.where });
        }
      } else if (r.sentence) {
        for (const s of sentences(text)) {
          if (r.sentence(s)) hits.push({ rule: r.rule, text: s, where: block.where });
        }
      }
    }
  }
  // Sentences all of the same length (Redo: from 15 sentences, deviation under 7 words).
  const lengths = blocks
    .flatMap((b) => sentences(b.text))
    .map((s) => words(s).length)
    .filter((n) => n > 0);
  if (lengths.length >= 15) {
    const mean = lengths.reduce((a, n) => a + n, 0) / lengths.length;
    const sd = Math.sqrt(lengths.reduce((a, n) => a + (n - mean) ** 2, 0) / lengths.length);
    if (sd < 7) {
      hits.push({
        rule: 'uniform',
        text: `${lengths.length} sentences, length deviation ${sd.toFixed(1)} words (people: about 12)`,
        where: 'all text',
      });
    }
  }
  return hits;
}
