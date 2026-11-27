import { bigSlots, carouselText, headlineWidth, templateTitle, wrapTitle } from '@reelkit/brand';
import type { PointsSlide } from '@reelkit/schema';
import { Magnifier } from '../../../lab/cutouts/office';
import { FROZEN, Cut, Layered, Text, TitleLines } from '../pieces';
import { bigColors, objectColors, type TemplateProps } from './shared';

/** Where the magnifier sits at FROZEN: its drawing drifts with the frame (office.tsx). */
const MAGNIFIER_DRIFT = {
  x: Math.sin(FROZEN * 0.05) * 90,
  y: Math.sin(FROZEN * 0.1) * 40,
};
/** Lens center from the right edge of the content box (724 px on Instagram), and its scale. */
const LENS = { right: 164, y: 320, scale: 2.9 };
/** Width the word in the lens may take (the hole is about 360 px across). */
const LENS_TEXT = 300;

/**
 * Points: the title top left, a giant office object bleeding off the top right with a word in
 * its lens, and two or three numbered points with layered giant numerals. Lab slide 2.
 */
export const Points: React.FC<TemplateProps<PointsSlide>> = ({ slide, p, cw, id }) => {
  const lens = { x: cw - LENS.right, y: LENS.y };
  const word = slide.object?.text;
  const wordSize = word ? Math.min(128, Math.floor(LENS_TEXT / headlineWidth(word, 1))) : 0;
  const pt = carouselText.point;
  const t = templateTitle.points;
  const lines = wrapTitle(slide.title, t.size, cw * t.width, slide.highlight);
  const colors = bigColors(p);
  const numeral = bigSlots.numeral.cap;
  const three = slide.points.length === 3;
  const top = three ? 600 : 650;
  const step = three ? 180 : 220;
  return (
    <>
      {slide.object && (
        <>
          <Cut id={`${id}obj`}>
            <Magnifier
              f={FROZEN}
              x={lens.x - MAGNIFIER_DRIFT.x}
              y={lens.y - MAGNIFIER_DRIFT.y}
              scale={LENS.scale}
              start={0}
              {...objectColors(p)}
              a={colors[0]!}
              b={colors.at(-1)!}
            />
          </Cut>
          {word && (
            <Text
              x={lens.x}
              y={lens.y}
              size={wordSize}
              color={p.text}
              style={{ transform: 'translate(-50%, -50%) rotate(-6deg)', whiteSpace: 'nowrap' }}
            >
              {word}
            </Text>
          )}
        </>
      )}
      <TitleLines lines={lines} highlight={slide.highlight} p={p} size={t.size} x={0} y={20} />
      {slide.points.map((point, i) => (
        <div key={i}>
          <Layered
            id={`${id}n${i}`}
            text={String(i + 1)}
            x={0}
            y={top + 140 + i * step}
            size={numeral}
            colors={colors.slice(0, 2)}
            step={12}
          />
          <TitleLines
            lines={wrapTitle(point, pt.size, cw * pt.width)}
            p={p}
            size={pt.size}
            x={cw - cw * pt.width}
            y={top + i * step}
            lineHeight={pt.lineHeight}
          />
        </div>
      ))}
    </>
  );
};
