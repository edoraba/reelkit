import { AbsoluteFill, Freeze, useCurrentFrame } from 'remotion';
import { SLIDES } from './content';
import { FROZEN } from './kit';
import { Manifesto } from './Manifesto';
import { Scheda } from './Scheda';
import { Storia } from './Storia';
import { Striscia } from './Striscia';

/**
 * Carousel lab (Phase 4 exploration): the same six-slide carousel in several design directions,
 * one still per frame (frame n = slide n + 1), each slide frozen at FROZEN so the cut-paper
 * motifs are fully grown.
 *   pnpm render:carousels  ->  packages/video/out/lab/carousels/<direction>/
 */
export const CAROUSEL_DIRECTIONS = ['striscia', 'manifesto', 'scheda', 'storia'] as const;
export type CarouselDirection = (typeof CAROUSEL_DIRECTIONS)[number];

const DIRECTIONS: Record<CarouselDirection, React.FC<{ slide: number }>> = {
  striscia: Striscia,
  manifesto: Manifesto,
  scheda: Scheda,
  storia: Storia,
};

export const CAROUSEL_LAB = { slides: SLIDES, width: 1080, height: 1350 } as const;

export const CarouselLab: React.FC<{ direction: CarouselDirection }> = ({ direction }) => {
  const slide = useCurrentFrame();
  const C = DIRECTIONS[direction];
  return (
    <AbsoluteFill>
      <Freeze frame={FROZEN}>
        <C slide={slide} />
      </Freeze>
    </AbsoluteFill>
  );
};
