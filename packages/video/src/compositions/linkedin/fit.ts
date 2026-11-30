import { useLayoutEffect } from 'react';
import { cancelRender, continueRender, delayRender, getRemotionEnvironment } from 'remotion';
import { fontsReady } from '../../brand/fonts';
import { FOOTER_TOP, M, W } from './ground';

/**
 * The overflow check of a LinkedIn image (LinkedIn post spec, "The composition and the
 * command"): the templates lay text out in the browser, so the page itself looks, once the fonts
 * are in, at every element marked `data-fit` and cancels the render on the first one that does
 * not fit. `pipeline linkedin` prints the message, so a cut or overflowing text never reaches the
 * review. Measured in composition pixels, so a scaled render or the Studio preview give the same
 * verdict as the full-size render.
 */

/** Slack for subpixel layout, px. */
const SLACK = 1;
/** Right edge of the column, and the lowest the content may reach (clear of the footer rule). */
export const FIT_BOX = { right: W - M + 2, bottom: FOOTER_TOP - 16 } as const;

/** How long to wait for the image to be laid out, ms (see `useFitCheck`). */
const LAYOUT_WAIT = { step: 20, max: 5000 } as const;

/** The first element of the image that overflows, described, or null. */
export function overflowOf(root: HTMLElement, width: number): string | null {
  const box = root.getBoundingClientRect();
  // The page may be scaled (Studio, --scale): back to composition pixels.
  const k = box.width / width;
  for (const el of root.querySelectorAll<HTMLElement>('[data-fit]')) {
    const field = el.dataset.fit;
    const r = el.getBoundingClientRect();
    const right = (r.right - box.left) / k;
    const bottom = (r.bottom - box.top) / k;
    // Only across: every box grows down with its text (a line's glyphs reach past a tight
    // line-height, which is not an overflow), and the footer limit below catches the height.
    if (el.scrollWidth > el.clientWidth + SLACK) {
      return `${field}: a word or a kept phrase is wider than its box (${el.scrollWidth} px in ${el.clientWidth}): shorten it`;
    }
    if (right > FIT_BOX.right) {
      return `${field}: runs past the right margin (right edge at ${Math.ceil(right)} px, at most ${FIT_BOX.right}): shorten it`;
    }
    if (bottom > FIT_BOX.bottom) {
      return `${field}: runs into the footer (bottom at ${Math.ceil(bottom)} px, at most ${FIT_BOX.bottom}): shorten the slide`;
    }
  }
  return null;
}

/**
 * Runs the check on the image under `root` (slide `index`, from 0) once the fonts are loaded and
 * the image is laid out, holding the render until it has looked; an overflow cancels the render
 * with "linkedin-overflow: slide <n>, <field>: ...". Remotion mounts a composition in an
 * off-screen portal of no size and moves it into the page afterwards, so the check waits until
 * the image has its size; a render that never lays it out fails rather than skip the check.
 */
export function useFitCheck(
  root: React.RefObject<HTMLDivElement | null>,
  index: number,
  width: number,
  /** What the image draws: a new slide at the same index (the lab) is measured again. */
  slide: unknown,
): void {
  useLayoutEffect(() => {
    const handle = delayRender(`LinkedIn overflow check of slide ${index + 1}`);
    let done = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      continueRender(handle);
    };
    const fail = (message: string) => {
      done = true;
      cancelRender(new Error(`linkedin-overflow: slide ${index + 1}, ${message}`));
    };
    const look = (waited: number) => {
      if (done) return;
      const el = root.current;
      if (!el || el.getBoundingClientRect().width === 0) {
        if (waited < LAYOUT_WAIT.max) {
          timer = setTimeout(() => look(waited + LAYOUT_WAIT.step), LAYOUT_WAIT.step);
        } else if (getRemotionEnvironment().isRendering) {
          fail(`the image was not laid out within ${LAYOUT_WAIT.max} ms, nothing was measured`);
        } else {
          finish();
        }
        return;
      }
      const problem = overflowOf(el, width);
      if (problem) fail(problem);
      else finish();
    };
    void fontsReady.then(() => look(0));
    return finish;
  }, [root, index, width, slide]);
}
