import { fitBig, GLYPH_SAFETY, headlineWidth, templateTitle, wrapTitle } from '@reelkit/brand';
import type { TagsSlide } from '@reelkit/schema';
import { Tag, Text, TitleLines, VerdictStamp } from '../pieces';
import { tagColors, type TemplateProps } from './shared';

const TILTS = [-5, 4, -3];

/**
 * Tags: the title, two or three names on big cut-paper tags stacked and turned, the stamp and the
 * body under them. Lab slide 4.
 */
export const Tags: React.FC<TemplateProps<TagsSlide>> = ({ slide, p, format, cw, id }) => {
  const t = templateTitle.tags;
  const lines = wrapTitle(slide.title, t.size, cw * t.width, slide.highlight);
  const three = slide.tags.length === 3;
  // One size for every tag: the longest name sets it.
  const size = Math.min(
    three ? 130 : 170,
    ...slide.tags.map((name) => fitBig(name, 'tag', format).size),
  );
  const h = Math.round(size * (three ? 1.5 : 1.45));
  const top = 40 + lines.length * t.size * 1.02 + (three ? 60 : 110);
  const step = h + (three ? 14 : 12);
  const last = top + (slide.tags.length - 1) * step + h;
  return (
    <>
      <TitleLines lines={lines} highlight={slide.highlight} p={p} size={t.size} x={0} y={40} />
      {slide.tags.map((name, i) => {
        const w = Math.min(cw * 0.86, headlineWidth(name, size) * GLYPH_SAFETY + 2 * size * 0.55);
        const { color, ink } = tagColors(p, i);
        return (
          <Tag
            key={name + i}
            id={`${id}tag${i}`}
            x={i % 2 === 0 ? 14 : Math.min(134, cw - w - 14)}
            y={top + i * step}
            w={w}
            h={h}
            color={color}
            ink={ink}
            tilt={TILTS[i]!}
            text={name}
            size={size}
          />
        );
      })}
      {slide.stamp && (
        <VerdictStamp
          id={`${id}stamp`}
          x={cw - 220}
          y={last + 40}
          word={slide.stamp.word}
          tone={slide.stamp.tone}
          size={70}
          rotate={-8}
          paperBehind
        />
      )}
      {slide.body && (
        <Text x={0} y={last + 120} width={cw - 120} size={56} color={p.text}>
          {slide.body}
        </Text>
      )}
    </>
  );
};
