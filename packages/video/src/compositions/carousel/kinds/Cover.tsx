import { fitBig, templateTitle, wrapTitle } from '@reelkit/brand';
import type { CoverSlide } from '@reelkit/schema';
import { Layered, Text, TitleLines } from '../pieces';
import { baselineFor, bigColors, stepOf, type TemplateProps } from './shared';

/**
 * Cover: the lead line, then one giant word or two set against each other (the first top left,
 * the second bottom right, a small "o" between), the sub line at the bottom. Lab slide 1.
 */
export const Cover: React.FC<TemplateProps<CoverSlide>> = ({ slide, p, format, cw, ch, id }) => {
  const t = templateTitle.cover;
  const lead = wrapTitle(slide.lead, t.size, cw * t.width);
  const first = bigColors(p);
  const sub = (
    <Text x={0} y={ch - 64} width={cw * 0.72} size={44} color={p.text}>
      {slide.sub}
    </Text>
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
        x={cw * 0.57}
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
        x={cw + 6}
        y={1000}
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
