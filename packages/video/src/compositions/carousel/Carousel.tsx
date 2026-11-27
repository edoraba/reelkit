import {
  bigSlots,
  carouselFormats,
  carouselText,
  cutoutPalette,
  refattura,
  safeZone,
  wrapTitle,
  type CarouselFormat,
} from '@reelkit/brand';
import type { Carousel, CarouselSlide } from '@reelkit/schema';
import { AbsoluteFill, Freeze, useCurrentFrame } from 'remotion';
import { Cover } from './kinds/Cover';
import { Cta } from './kinds/Cta';
import { Points } from './kinds/Points';
import type { TemplateProps } from './kinds/shared';
import { Tags } from './kinds/Tags';
import { Word } from './kinds/Word';
import { SlideMotifs } from './motifs';
import { Folio, FROZEN, Slide } from './pieces';
import { sampleCarousel } from './sample';

/**
 * A carousel post (D-048): one frame per slide, each frozen at FROZEN so the cut-paper motifs
 * are grown. Rendered as `Carousel-ig` (1080x1350) and `Carousel-tiktok` (1080x1920) by
 * `pnpm pipeline carousel <id>`; the templates lay themselves out in the format's content box.
 */
/**
 * Bottom of the Instagram page number: above the wave bands, in a corner the motifs leave free
 * (final review of the carousels: a star and a frond covered it).
 */
const FOLIO_BOTTOM = 104;

/**
 * How far the motifs of a word slide move down so they stay under its body: the motifs are set
 * for a body of two lines, the template takes up to four.
 */
function motifShift(slide: CarouselSlide, format: CarouselFormat): number {
  if (slide.kind !== 'word' || !slide.body) return 0;
  const b = carouselText.wordBody;
  const lines = wrapTitle(slide.body, b.size, carouselFormats[format].content.w * b.width).length;
  return Math.max(0, lines - 2) * b.size * b.lineHeight;
}

export type CarouselProps = {
  carousel: Carousel;
  format: CarouselFormat;
  /** Outlines of the content box and the giant-word slots, and the TikTok interface areas. */
  debug?: boolean;
};

export const carouselDefaults = (format: CarouselFormat): CarouselProps => ({
  carousel: sampleCarousel,
  format,
});

const TEMPLATES: {
  [K in CarouselSlide['kind']]: React.FC<TemplateProps<Extract<CarouselSlide, { kind: K }>>>;
} = {
  cover: Cover,
  word: Word,
  points: Points,
  tags: Tags,
  cta: Cta,
};

export const CarouselComposition: React.FC<CarouselProps> = ({ carousel, format, debug }) => {
  const index = useCurrentFrame();
  const slide = carousel.slides[index] ?? carousel.slides[0]!;
  const p = cutoutPalette(slide.palette);
  const fmt = carouselFormats[format];
  const T = TEMPLATES[slide.kind] as React.FC<TemplateProps>;
  const id = `c${index}`;
  return (
    <AbsoluteFill>
      <Freeze frame={FROZEN}>
        <Slide bg={p.bg} id={id} width={fmt.width} height={fmt.height}>
          <SlideMotifs
            postId={carousel.postId}
            index={index}
            kind={slide.kind}
            p={p}
            format={format}
            id={id}
            shift={motifShift(slide, format)}
          />
          <div
            style={{
              position: 'absolute',
              left: fmt.content.x,
              top: fmt.content.y,
              width: fmt.content.w,
              height: fmt.content.h,
            }}
          >
            <T slide={slide} p={p} format={format} cw={fmt.content.w} ch={fmt.content.h} id={id} />
          </div>
          {format === 'ig' && (
            <Folio
              n={index + 1}
              total={carousel.slides.length}
              color={p.text}
              bottom={FOLIO_BOTTOM}
            />
          )}
          {debug && <Debug format={format} kind={slide.kind} />}
        </Slide>
      </Freeze>
    </AbsoluteFill>
  );
};

/** Check overlay: content box, the width of the giant-word slots, TikTok interface areas. */
const Debug: React.FC<{ format: CarouselFormat; kind: CarouselSlide['kind'] }> = ({
  format,
  kind,
}) => {
  const { width, height, content: c } = carouselFormats[format];
  const slots =
    kind === 'cover'
      ? (['cover-a', 'cover-b'] as const)
      : kind === 'word'
        ? (['word'] as const)
        : kind === 'tags'
          ? (['tag'] as const)
          : [];
  const line = `4px dashed ${refattura.stampRed}`;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: c.x,
          top: c.y,
          width: c.w,
          height: c.h,
          outline: line,
        }}
      />
      {slots.map((s, i) => (
        <div
          key={s}
          style={{
            position: 'absolute',
            left: c.x,
            top: c.y + 300 + i * 60,
            width: c.w * bigSlots[s].width,
            height: 8,
            background: refattura.stampRed,
          }}
        />
      ))}
      {format === 'tiktok' && (
        <>
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: height - safeZone.bottom,
              width,
              height: safeZone.bottom,
              background: refattura.stampRed,
              opacity: 0.25,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: width - safeZone.right,
              top: 0,
              width: safeZone.right,
              height,
              background: refattura.stampRed,
              opacity: 0.25,
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width,
              height: safeZone.top,
              background: refattura.stampRed,
              opacity: 0.25,
            }}
          />
        </>
      )}
    </>
  );
};
