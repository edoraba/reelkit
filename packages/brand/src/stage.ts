/**
 * Where explainer scenes live in the 1080x1920 frame (D-038): the stage between the headline
 * and the mascot, inside the safe zone. Used by the video to place cards and by the planner
 * and the post check to keep the mascot and the safe zone clear of them.
 */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The stage: from the headline bottom (it depends on the lines) down to above the mascot. */
export const stage = { left: 64, right: 930, bottom: 1150 } as const;

/** Headline while a beat has a scene: smaller, so the card fits under it. */
export const compactHeadline = { size: 76, line: 82, maxLines: 3, charWidth: 37 } as const;

/** The product scene window and the karaoke line above it. */
export const appWindow: Box = { x: 64, y: 560, w: 866, h: 600 };
export const karaokeLine = { y: 470, size: 72 } as const;

/** Space between the headline and a card: the sticker border and the tilt need room. */
const GAP = 44;
/** Height of each inline card at most (its drawing fits in it): the obstacle the mascot avoids. */
/**
 * Frames after a card enters until its own animation is done, read from the scene kit
 * (packages/video/src/scenes/kit): the entry pop of Card.tsx (ENTER 8); the invoice's VAT mark
 * ramp(12, 8); the calendar circle ramp(10, 10); the choice's second card 4 frames late, or its
 * pick ramp(PICK_AT 18, 8); the stamp slam pop(0, 6) inside the entry; the strike's right line
 * pop(16, 8); the notification's lines pop(6 + 8 i, 8), three lines at most. A counter settles
 * with the reel's roll (SceneLayer.tsx) and its thump: 4 + clamp(beat end - entry - 4, 12, 45)
 * + counterThumpFrames.
 */
export const cardSettleFrames: Record<string, number> = {
  invoice: 20,
  calendar: 20,
  choice: 12,
  'choice-pick': 26,
  stamp: 8,
  strike: 24,
  notification: 30,
};

/** Frames a card takes to leave (Card.tsx): it fades and shrinks before its scene ends. */
export const cardExitFrames = 6;

/** Frames of a counter's thump after its number lands (Counter.tsx). */
export const counterThumpFrames = 8;

const CARD_HEIGHT: Record<string, number> = {
  counter: 260,
  stamp: 260,
  notification: 300,
  choice: 300,
  strike: 300,
  invoice: 330,
  calendar: 390,
};

/**
 * The box of a scene card. `kind` is a `SceneKind` of `@reelkit/schema` (the brand package
 * does not depend on the schema); `headlineBottom` is the y where the (compact) headline ends.
 */
export function sceneBox(kind: string, headlineBottom: number): Box {
  if (kind === 'app') return appWindow;
  const top = headlineBottom + GAP;
  const cap = CARD_HEIGHT[kind] ?? 390;
  return {
    x: stage.left,
    y: top,
    w: stage.right - stage.left,
    h: Math.max(0, Math.min(cap, stage.bottom - top)),
  };
}

/** Headline text box width (x 96 to 930). */
export const HEADLINE_WIDTH = 834;

/** Lines a headline takes, estimated from an average character width (no text measuring). */
export function estimateLines(text: string, charWidth: number, width = HEADLINE_WIDTH): number {
  const perLine = Math.floor(width / charWidth);
  let lines = 1;
  let used = 0;
  for (const w of text.split(/\s+/)) {
    const len = w.length + (used > 0 ? 1 : 0);
    if (used + len > perLine && used > 0) {
      lines++;
      used = w.length;
    } else used += len;
  }
  return lines;
}

/**
 * Bottom of a compact headline of `lines` lines starting at the headline top (y 480). Not
 * capped: a fourth line pushes the card down (and the checks refuse it, see `maxLines`).
 */
export function compactHeadlineBottom(lines: number): number {
  return 480 + lines * compactHeadline.line;
}

/** Lines of a beat's text as a compact headline. */
export const compactLines = (text: string): number =>
  estimateLines(text, compactHeadline.charWidth);

/**
 * The box of a scene card under the compact headlines of the beats it covers: the one rule the
 * video, the planner and the post check share (D-038).
 */
export function cardBoxFor(kind: string, texts: readonly string[]): Box {
  const bottom = Math.max(...texts.map((t) => compactHeadlineBottom(compactLines(t))));
  return sceneBox(kind, bottom);
}
