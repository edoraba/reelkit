import { carouselText, fitBig, templateTitle, WORD_BODY_Y, wrapTitle } from '@reelkit/brand';
import type { WordSlide } from '@reelkit/schema';
import { Kicker, Layered, Text, TitleLines, VerdictStamp } from '../pieces';
import { accentOn, baselineFor, bigColors, stampX, stepOf, type TemplateProps } from './shared';

const BODY_Y = WORD_BODY_Y;

/**
 * Word: an optional DM Mono overline, the title, one giant word or number in the middle, the body
 * under it, the stamp on paper beside the title. Lab slides 3 (TD17) and 5 (22%).
 */
export const Word: React.FC<TemplateProps<WordSlide>> = ({ slide, p, format, cw, id }) => {
  const t = templateTitle.word;
  const lines = wrapTitle(slide.title, t.size, cw * t.width, slide.highlight);
  const titleTop = 60;
  const titleBottom = titleTop + lines.length * t.size * 1.02;
  const { size } = fitBig(slide.big, 'word', format);
  const center = (titleBottom + 40 + BODY_Y - 20) / 2;
  const b = carouselText.wordBody;
  const body = slide.body ? wrapTitle(slide.body, b.size, cw * b.width) : [];
  const stampSize = slide.stamp && slide.stamp.word.length > 3 ? 70 : 94;
  return (
    <>
      {slide.overline && <Kicker text={slide.overline} x={0} y={2} color={accentOn(p)} size={26} />}
      <TitleLines
        lines={lines}
        highlight={slide.highlight}
        p={p}
        size={t.size}
        x={0}
        y={titleTop}
      />
      {slide.stamp && (
        <VerdictStamp
          id={`${id}stamp`}
          x={stampX(slide.stamp.word, stampSize, cw)}
          y={titleBottom + stampSize * 0.66 + 10}
          word={slide.stamp.word}
          tone={slide.stamp.tone}
          size={stampSize}
          rotate={9}
          paperBehind
        />
      )}
      <Layered
        id={`${id}big`}
        text={slide.big}
        x={cw / 2}
        y={baselineFor(center, size)}
        size={size}
        colors={bigColors(p)}
        step={stepOf(size)}
        anchor="middle"
        rotate={-3.5}
      />
      <TitleLines lines={body} p={p} size={b.size} x={0} y={BODY_Y} lineHeight={b.lineHeight} />
    </>
  );
};
