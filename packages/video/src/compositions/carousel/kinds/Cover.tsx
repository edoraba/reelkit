import {
  carouselText,
  fitBig,
  GLYPH_SAFETY,
  headlineWidth,
  templateTitle,
  wrapTitle,
} from '@reelkit/brand';
import type { CoverSlide } from '@reelkit/schema';
import { Layered, Text, TitleLines } from '../pieces';
import { baselineFor, bigColors, stepOf, type TemplateProps } from './shared';

/**
 * Cover: the lead line, then one giant word or two set against each other (the first top left,
 * the second bottom right, a small "o" after the first), the sub line at the bottom of the
 * content box. Lab slide 1.
 */
export const Cover: React.FC<TemplateProps<CoverSlide>> = ({ slide, p, format, cw, ch, id }) => {
  const t = templateTitle.cover;
  const lead = wrapTitle(slide.lead, t.size, cw * t.width);
  const first = bigColors(p);
  const s = carouselText.coverSub;
  const subLines = wrapTitle(slide.sub, s.size, cw * s.width);
  // Anchored by its bottom edge, so a second line grows upward, never out of the content box.
  const sub = (
    <TitleLines
      lines={subLines}
      p={p}
      size={s.size}
      x={0}
      y={ch - subLines.length * s.size * s.lineHeight}
      lineHeight={s.lineHeight}
    />
  );
  if (typeof slide.big === 'string') {
    const { size } = fitBig(slide.big, 'cover-one', format);
    return (
      <>
        <TitleLines lines={lead} p={p} size={t.size} x={0} y={66} />
        <Layered
          id={`${id}big`}
          text={slide.big}
          x={cw / 2}
          y={baselineFor(ch * 0.55, size)}
          size={size}
          colors={first}
          step={stepOf(size)}
          anchor="middle"
          rotate={-3}
        />
        {sub}
      </>
    );
  }
  const [a, b] = slide.big;
  const sa = fitBig(a, 'cover-a', format).size;
  const sb = fitBig(b, 'cover-b', format).size;
  const second = bigColors(p, [first[0]!]);
  // The "o" starts after the first word's back layer, wherever its width puts it.
  const firstRight = -6 + headlineWidth(a, sa) * GLYPH_SAFETY + 2 * stepOf(sa);
  // On TikTok the second word's layers stay out of the right column of buttons.
  const secondEnd = format === 'tiktok' ? cw - 2 * stepOf(sb) : cw + 6;
  return (
    <>
      <TitleLines lines={lead} p={p} size={t.size} x={0} y={66} />
      <Layered
        id={`${id}a`}
        text={a}
        x={-6}
        y={590}
        size={sa}
        colors={first}
        step={stepOf(sa)}
        rotate={-3}
      />
      <Text
        x={Math.max(cw * 0.57, firstRight + 24)}
        y={450}
        size={150}
        color={first[1] ?? p.text}
        style={{ transform: 'rotate(-8deg)' }}
      >
        o
      </Text>
      <Layered
        id={`${id}b`}
        text={b}
        x={secondEnd}
        // Turned about its right end, the word drops about 60 px at its left: 950 keeps it above
        // a two-line sub, which is anchored to the bottom of the box.
        y={950}
        size={sb}
        colors={second}
        step={stepOf(sb)}
        anchor="end"
        rotate={-4}
      />
      {sub}
    </>
  );
};
