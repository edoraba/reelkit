import { fontFiles, fontSets, type FontChoice, type FontSetName } from '@reelkit/brand';
import { loadFont } from '@remotion/fonts';
import { cancelRender, continueRender, delayRender, staticFile } from 'remotion';

// Load every font once at module level; loadFont delays the render until the font is ready.
const loads = Object.values(fontFiles).map((f) =>
  'sizeAdjust' in f
    ? loadAdjusted(f)
    : loadFont({
        family: f.family,
        url: staticFile(f.file),
        weight: f.weight,
        style: 'style' in f ? f.style : 'normal',
      }),
);

/**
 * Resolves once every face is loaded and added to the document. `document.fonts.ready` is not
 * enough: a face joins the document only after its load, so `ready` can resolve before it (the
 * LinkedIn overflow check measures text after this).
 */
export const fontsReady: Promise<void> = Promise.all(loads).then(() => undefined);

/**
 * A face limited to some characters and scaled (the headline digits, D-037). `loadFont` has
 * no `size-adjust`, so the FontFace is built here, with the same render delay.
 */
function loadAdjusted(f: {
  family: string;
  file: string;
  weight: string;
  unicodeRange: string;
  sizeAdjust: string;
}): Promise<void> {
  const handle = delayRender(`Loading font ${f.family}`);
  const descriptors = { weight: f.weight, unicodeRange: f.unicodeRange, sizeAdjust: f.sizeAdjust };
  const face = new FontFace(
    f.family,
    `url('${staticFile(f.file)}') format('truetype')`,
    descriptors,
  );
  return face
    .load()
    .then(() => {
      document.fonts.add(face);
      continueRender(handle);
    })
    .catch((err: unknown) => cancelRender(err));
}

export interface ResolvedFont {
  fontFamily: string;
  fontWeight: number;
}

function resolve(choice: FontChoice, fallback: string): ResolvedFont {
  return {
    fontFamily: `'${fontFiles[choice.font].family}', ${fallback}`,
    fontWeight: choice.weight,
  };
}

/** CSS font props for the three roles of a font set. */
export function fontsOf(set: FontSetName): {
  display: ResolvedFont;
  hand: ResolvedFont;
  mono: ResolvedFont;
} {
  const s = fontSets[set];
  return {
    display: resolve(s.display, 'sans-serif'),
    hand: resolve(s.hand, 'cursive'),
    mono: resolve(s.mono, 'monospace'),
  };
}
