import type { ReelTimeline, Scene, TimelineBeat } from '@reelkit/schema';

/**
 * Lab of the explainer scenes (D-038): one beat per inline kind, rotating through the six
 * palettes, on the real Reel composition (no voice, no mascot plan). Hand-written timings:
 * words every 220 ms, the card on the third word, beats of 1.9 s.
 *   pnpm render:scenes  ->  packages/video/out/lab/scenes/scenes.mp4 and one still per kind
 */
const BEAT_MS = 1900;
const WORD_MS = 220;

const LAB: Array<{ say: string; palette: string; scene: Scene; ms?: number }> = [
  {
    say: 'Ti arriva la fattura di Meta Ads senza IVA?',
    palette: 'blu',
    scene: {
      kind: 'invoice',
      supplier: 'Meta Platforms Ireland',
      country: 'Irlanda',
      number: 'FBADS-118204',
      amount: 1240,
      vat: 'VAT reverse charge',
    },
  },
  {
    say: "L'IVA da integrare, al 22%.",
    palette: 'notte',
    scene: { kind: 'counter', to: 272.8, unit: '€', label: 'IVA da integrare' },
  },
  {
    say: 'Il commercialista ti scrive a fine mese.',
    palette: 'ghiaccio',
    scene: {
      kind: 'notification',
      sender: 'Commercialista',
      lines: ['Mi mandi le fatture estere?', 'Entro venerdì, grazie'],
      app: 'chat',
    },
  },
  {
    say: 'A mano o in automatico?',
    palette: 'lavanda',
    scene: { kind: 'choice', a: 'A mano, una alla volta', b: 'In automatico', pick: 'b' },
  },
  {
    say: 'Segna la data sul calendario.',
    palette: 'azzurro',
    scene: { kind: 'calendar', month: 'dicembre', day: 16, label: 'Invio autofatture' },
  },
  {
    say: 'Autofattura dimenticata?',
    palette: 'viola',
    scene: { kind: 'stamp', word: 'SANZIONE' },
  },
  {
    say: 'Il codice giusto è il TD17.',
    palette: 'blu',
    scene: { kind: 'strike', wrong: 'TD01 fattura', right: 'TD17 autofattura' },
  },
  // The product scene: one window across five beats, one state each (block 3).
  {
    say: 'Carichi i PDF delle fatture estere.',
    palette: 'azzurro',
    scene: { kind: 'app', state: 'upload', focus: 'dropzone' },
    ms: 2800,
  },
  {
    say: 'Refattura legge ogni fattura.',
    palette: 'azzurro',
    scene: { kind: 'app', state: 'processing' },
    ms: 2400,
  },
  {
    say: 'Controlli il tipo, TD17 o TD18.',
    palette: 'azzurro',
    scene: { kind: 'app', state: 'review', focus: 'button' },
    ms: 2400,
  },
  {
    say: 'La crea su Fatture in Cloud, che la invia allo SdI.',
    palette: 'azzurro',
    scene: { kind: 'app', state: 'list', focus: 'badge' },
    ms: 2800,
  },
  {
    say: "E l'XML resta sempre a portata.",
    palette: 'azzurro',
    scene: { kind: 'app', state: 'xml' },
    ms: 2200,
  },
];

let cursor = 300;
const beats: TimelineBeat[] = LAB.map((b, i) => {
  const startMs = cursor;
  const length = b.ms ?? BEAT_MS;
  cursor += length;
  const words = b.say.split(' ');
  const units = words.map((text, w) => ({
    text,
    startMs: startMs + w * WORD_MS,
    endMs: startMs + (w + 1) * WORD_MS - 20,
  }));
  // The app window enters on the first word: it stays across its beats.
  const at = b.scene.kind === 'app' ? units[0]! : units[Math.min(2, units.length - 1)]!;
  return {
    id: `b${String(i + 1).padStart(2, '0')}`,
    palette: b.palette,
    startMs,
    endMs: startMs + length,
    units,
    scene: { ...b.scene, atMs: at.startMs, untilMs: startMs + length },
  };
});

export const scenesLabProps: ReelTimeline = {
  postId: '2026-11-23-scenes-lab',
  kicker: 'Lab scene',
  audio: '',
  durationMs: cursor,
  beats,
  speech: [],
};

/** Frames for the stills: inline cards settled, app states once the camera has landed. */
export const scenesLabStills = beats.map((b) => ({
  kind: b.scene!.kind === 'app' ? `app-${(b.scene as { state: string }).state}` : b.scene!.kind,
  frame: Math.round((b.scene!.atMs / 1000) * 30) + (b.scene!.kind === 'app' ? 40 : 22),
}));
