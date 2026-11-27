import type { CutoutPaletteKey } from '@reelkit/brand';
import type { Eyes, PropKind, Scene } from '@reelkit/schema';
import type { PoseName } from '../../mascot/poses';

/**
 * The five reels of the first batch as covers (Phase 4 lab): the hook palette, a title of at
 * most six words with one highlighted part, a giant word, the hook's scene card and the
 * mascot's pose for the topic. Published text, so Italian.
 */
export interface CoverContent {
  id: string;
  palette: CutoutPaletteKey;
  title: string;
  highlight: string;
  /** One giant word, or two set against each other. */
  big: string | [string, string];
  scene: Scene;
  mascot: { pose: PoseName; eyes?: Eyes; hold?: PropKind; gaze?: { x: number; y: number } };
  /** A rubber stamp in the mascot direction. */
  stamp: { word: string; tone: 'ok' | 'no' };
}

export const COVERS: CoverContent[] = [
  {
    id: '2026-11-24-td17-servizi-esteri',
    palette: 'blu',
    title: 'Meta Ads senza IVA?',
    highlight: 'senza IVA',
    big: 'TD17',
    scene: {
      kind: 'invoice',
      supplier: 'Meta Platforms Ireland',
      country: 'Irlanda',
      number: 'FBADS-118204',
      amount: 500,
      vat: 'VAT reverse charge',
    },
    mascot: { pose: 'point', eyes: 'open', gaze: { x: -0.6, y: -0.3 } },
    stamp: { word: 'TD17', tone: 'ok' },
  },
  {
    id: '2026-12-07-errori-iva-due-volte',
    palette: 'notte',
    title: "L'IVA pagata due volte",
    highlight: 'due volte',
    big: 'x2',
    scene: {
      kind: 'invoice',
      supplier: 'AWS EMEA SARL',
      country: 'Italia',
      number: 'IT26-0481920',
      amount: 100,
      vat: 'IVA 22%',
    },
    mascot: { pose: 'shrug', eyes: 'wide' },
    stamp: { word: 'NO', tone: 'no' },
  },
  {
    id: '2026-12-11-storie-fattura-in-dollari',
    palette: 'viola',
    title: 'Fattura in dollari, che cambio?',
    highlight: 'cambio',
    big: 'USD',
    scene: {
      kind: 'invoice',
      supplier: 'Figma, Inc.',
      country: 'Stati Uniti',
      number: 'INV-30871',
      amount: 200,
      currency: 'USD',
      vat: 'Not charged',
    },
    mascot: { pose: 'hold', eyes: 'open', hold: 'calculator' },
    stamp: { word: 'CAMBIO', tone: 'ok' },
  },
  {
    id: '2026-12-14-a-o-b-td17-td18',
    palette: 'lavanda',
    title: 'Software tedesco, quale codice?',
    highlight: 'codice',
    big: ['TD17', 'TD18'],
    scene: { kind: 'choice', a: 'TD17', b: 'TD18' },
    mascot: { pose: 'think', eyes: 'open', gaze: { x: 0.5, y: -0.5 } },
    stamp: { word: 'A o B?', tone: 'ok' },
  },
  {
    id: '2026-12-18-lo-risolve-lotto-fine-mese',
    palette: 'azzurro',
    title: 'Cinque fatture estere a fine mese',
    highlight: 'fine mese',
    big: '5',
    scene: { kind: 'calendar', month: 'novembre', day: 30, label: '5 fatture estere' },
    mascot: { pose: 'hold', eyes: 'happy', hold: 'pdf' },
    stamp: { word: '5 PDF', tone: 'ok' },
  },
];
