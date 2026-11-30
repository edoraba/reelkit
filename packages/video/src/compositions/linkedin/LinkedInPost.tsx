import type { LinkedInSlide } from '@reelkit/schema';
import { useRef } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { useFitCheck } from './fit';
import { GROUND, W } from './ground';
import { Backdrop, Footer } from './pieces';
import { linkedinSample } from './sample';
import { Caso, Checklist, Confronto, Numero, Prodotto, Regola } from './templates';

/**
 * A LinkedIn post's creative (LinkedIn post spec, D-056): one 1080x1350 image per frame, in the
 * sober system approved on the LinkedIn lab. Rendered by `pnpm pipeline linkedin <id>` as
 * `LinkedInPost`; the lab draws its samples through `LinkedInSlideView` too, so the two never
 * drift apart.
 */
export { LINKEDIN_POST } from './ground';

export type LinkedInPostProps = { slides: LinkedInSlide[] };

export const linkedinDefaults: LinkedInPostProps = { slides: linkedinSample };

const Template: React.FC<{ slide: LinkedInSlide }> = ({ slide }) => {
  const g = GROUND[slide.bg];
  switch (slide.template) {
    case 'numero':
      return <Numero s={slide} g={g} />;
    case 'regola':
      return <Regola s={slide} g={g} />;
    case 'caso':
      return <Caso s={slide} g={g} />;
    case 'confronto':
      return <Confronto s={slide} g={g} />;
    case 'prodotto':
      return <Prodotto s={slide} g={g} />;
    case 'checklist':
      return <Checklist s={slide} g={g} />;
  }
};

/** One image: the ground, the template, the footer with the folio; checked for overflow. */
export const LinkedInSlideView: React.FC<{
  slide: LinkedInSlide;
  index: number;
  folio?: string;
}> = ({ slide, index, folio }) => {
  const root = useRef<HTMLDivElement>(null);
  useFitCheck(root, index, W, slide);
  return (
    <AbsoluteFill ref={root} style={{ background: GROUND[slide.bg].bg }}>
      <Backdrop bg={slide.bg} />
      <Template slide={slide} />
      <Footer bg={slide.bg} g={GROUND[slide.bg]} folio={folio} />
    </AbsoluteFill>
  );
};

export const LinkedInPostComposition: React.FC<LinkedInPostProps> = ({ slides }) => {
  const frame = useCurrentFrame();
  const index = Math.min(frame, slides.length - 1);
  return (
    <LinkedInSlideView
      slide={slides[index]!}
      index={index}
      folio={slides.length > 1 ? `${index + 1} / ${slides.length}` : undefined}
    />
  );
};
