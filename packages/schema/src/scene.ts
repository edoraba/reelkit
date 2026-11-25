import { z } from 'zod';

/**
 * Explainer scenes (D-038): one per beat at most, entering on a word of the beat (`at`,
 * default its first word) and staying until the beat ends, the next scene, the next palette
 * change, or the end of the beat named in `until`. Texts are published, in Italian.
 */
const timing = {
  /** Word of the beat's `say` the scene enters on. */
  at: z.string().optional(),
  /** A later beat id: the scene stays until that beat ends. */
  until: z.string().optional(),
};

export const CounterScene = z.object({
  kind: z.literal('counter'),
  from: z.number().optional(),
  to: z.number(),
  unit: z.enum(['€', '%']).optional(),
  label: z.string().optional(),
  ...timing,
});

export const NotificationScene = z.object({
  kind: z.literal('notification'),
  sender: z.string(),
  lines: z.array(z.string()).min(1).max(3),
  app: z.enum(['mail', 'chat']).optional(),
  ...timing,
});

export const ChoiceScene = z.object({
  kind: z.literal('choice'),
  a: z.string(),
  b: z.string(),
  pick: z.enum(['a', 'b']).optional(),
  ...timing,
});

export const CalendarScene = z.object({
  kind: z.literal('calendar'),
  /** Italian month name as shown ("dicembre"). */
  month: z.string(),
  day: z.number().int().min(1).max(31),
  label: z.string(),
  ...timing,
});

export const StampScene = z.object({
  kind: z.literal('stamp'),
  word: z.enum(['SANZIONE', 'OK', 'SCADUTA', 'INVIATA']),
  ...timing,
});

export const StrikeScene = z.object({
  kind: z.literal('strike'),
  wrong: z.string(),
  right: z.string(),
  ...timing,
});

/** The foreign supplier invoice as the viewer receives it (no Italian VAT). */
export const InvoiceScene = z.object({
  kind: z.literal('invoice'),
  supplier: z.string(),
  country: z.string(),
  number: z.string(),
  amount: z.number(),
  /** Currency of the amount as printed: euro by default, dollars for a US supplier. */
  currency: z.enum(['EUR', 'USD']).optional(),
  /** The VAT line as printed ("VAT reverse charge"). */
  vat: z.string(),
  ...timing,
});

export const AppState = z.enum(['upload', 'processing', 'review', 'list', 'xml']);
export type AppState = z.infer<typeof AppState>;

/** The rebuilt Refattura interface (spec section 4). */
export const AppScene = z.object({
  kind: z.literal('app'),
  state: AppState,
  /** Region the camera frames: dropzone, row:<n>, button, badge:<n>, xml. */
  focus: z.string().optional(),
  ...timing,
});

export const Scene = z.discriminatedUnion('kind', [
  CounterScene,
  NotificationScene,
  ChoiceScene,
  CalendarScene,
  StampScene,
  StrikeScene,
  InvoiceScene,
  AppScene,
]);
export type Scene = z.infer<typeof Scene>;
export type SceneKind = Scene['kind'];

/**
 * The beats each scene covers: from the beat that carries it to the beat named in `until`
 * (or itself), cut before the next scene or the next palette change. Every covered beat has
 * the compact headline, and the card sits under the lowest of those headlines (D-038).
 */
export function sceneSpans(
  beats: ReadonlyArray<{ id: string; palette: string; scene?: { until?: string } }>,
): Array<{ owner: number; last: number }> {
  const spans: Array<{ owner: number; last: number }> = [];
  beats.forEach((b, i) => {
    if (!b.scene) return;
    const until = b.scene.until ? beats.findIndex((x) => x.id === b.scene!.until) : i;
    let last = Math.max(i, until);
    for (let k = i + 1; k <= last; k++) {
      if (beats[k]!.scene || beats[k]!.palette !== b.palette) {
        last = k - 1;
        break;
      }
    }
    spans.push({ owner: i, last });
  });
  return spans;
}
