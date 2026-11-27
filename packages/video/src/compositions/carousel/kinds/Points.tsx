import { bigSlots, templateTitle, wrapTitle } from '@reelkit/brand';
import type { PointsSlide } from '@reelkit/schema';
import { Magnifier } from '../../../lab/cutouts/office';
import { FROZEN, Cut, Layered, Text, TitleLines } from '../pieces';
import { bigColors, objectColors, type TemplateProps } from './shared';

/** Where the magnifier sits at FROZEN: its drawing drifts with the frame (office.tsx). */
const MAGNIFIER_DRIFT = {
  x: Math.sin(FROZEN * 0.05) * 90,
  y: Math.sin(FROZEN * 0.1) * 40,
};
const LENS = { x: 724, y: 320, scale: 2.9 };

/**
 * Points: the title top left, a giant office object bleeding off the top right with a word in
 * its lens, and two or three numbered points with layered giant numerals. Lab slide 2.
 */
export const Points: React.FC<TemplateProps<PointsSlide>> = ({ slide, p, cw, id }) => {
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
              x={LENS.x - MAGNIFIER_DRIFT.x}
              y={LENS.y - MAGNIFIER_DRIFT.y}
              scale={LENS.scale}
              start={0}
              {...objectColors(p)}
              a={colors[0]!}
              b={colors.at(-1)!}
            />
          </Cut>
          {slide.object.text && (
            <Text
              x={LENS.x}
              y={LENS.y}
              size={128}
              color={p.text}
              style={{ transform: 'translate(-50%, -50%) rotate(-6deg)', whiteSpace: 'nowrap' }}
            >
              {slide.object.text}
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
          <Text x={194} y={top + i * step} width={cw - 194} size={62} color={p.text}>
            {point}
          </Text>
        </div>
      ))}
    </>
  );
};
