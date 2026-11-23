import type { ReelTimeline, Scene, TimelineBeat } from '@reelkit/schema';

/**
 * Lab of the explainer scenes (D-038): one beat per inline kind, rotating through the six
 * palettes, on the real Reel composition (no voice, no mascot plan). Hand-written timings:
 * words every 220 ms, the card on the third word, beats of 1.9 s.
 *   pnpm render:scenes  ->  packages/video/out/lab/scenes/scenes.mp4 and one still per kind
 */
const BEAT_MS = 1900;
const WORD_MS = 220;

const LAB: Array<{ say: string; palette: string; scene: Scene }> = [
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
];

const beats: TimelineBeat[] = LAB.map((b, i) => {
  const startMs = 300 + i * BEAT_MS;
  const words = b.say.split(' ');
  const units = words.map((text, w) => ({
    text,
    startMs: startMs + w * WORD_MS,
    endMs: startMs + (w + 1) * WORD_MS - 20,
  }));
  return {
    id: `b${String(i + 1).padStart(2, '0')}`,
    palette: b.palette,
    startMs,
    endMs: startMs + BEAT_MS,
    units,
    scene: {
      ...b.scene,
      atMs: units[Math.min(2, units.length - 1)]!.startMs,
      untilMs: startMs + BEAT_MS,
    },
  };
});

export const scenesLabProps: ReelTimeline = {
  postId: '2026-11-23-scenes-lab',
  kicker: 'Lab scene',
  audio: '',
  durationMs: 300 + LAB.length * BEAT_MS,
  beats,
  speech: [],
};

/** Frame where each card is settled, for the stills: 40 frames after it entered. */
export const scenesLabStills = beats.map((b) => ({
  kind: b.scene!.kind,
  frame: Math.round((b.scene!.atMs / 1000) * 30) + 40,
}));
