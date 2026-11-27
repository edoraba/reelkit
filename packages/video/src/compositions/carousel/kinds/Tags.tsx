import {
  carouselText,
  GLYPH_SAFETY,
  headlineWidth,
  tagsLayout,
  templateTitle,
  wrapTitle,
} from '@reelkit/brand';
import type { TagsSlide } from '@reelkit/schema';
import { Tag, TitleLines, VerdictStamp } from '../pieces';
import { stampX, tagColors, type TemplateProps } from './shared';

const TILTS = [-5, 4, -3];

/**
 * Tags: the title, two or three names on big cut-paper tags stacked and turned, the stamp and the
 * body under them. Lab slide 4.
 */
export const Tags: React.FC<TemplateProps<TagsSlide>> = ({ slide, p, format, cw, id }) => {
  const t = templateTitle.tags;
  const lines = wrapTitle(slide.title, t.size, cw * t.width, slide.highlight);
  // One size for every tag (the longest name sets it); the check uses the same layout.
  const { size, h, top, step, last, bodyY } = tagsLayout(slide.tags, lines.length, format);
  const b = carouselText.tagsBody;
  const body = slide.body ? wrapTitle(slide.body, b.size, cw * b.width) : [];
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
          x={stampX(slide.stamp.word, 70, cw)}
          y={last + 40}
          word={slide.stamp.word}
          tone={slide.stamp.tone}
          size={70}
          rotate={-8}
          paperBehind
        />
      )}
      <TitleLines lines={body} p={p} size={b.size} x={0} y={bodyY} lineHeight={b.lineHeight} />
    </>
  );
};
