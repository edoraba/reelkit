import { LinkedInSlide } from '@reelkit/schema';
import { useCurrentFrame } from 'remotion';
import { LINKEDIN_POST, LinkedInSlideView } from '../../compositions/linkedin/LinkedInPost';
import content from './content.json';

/**
 * LinkedIn creative lab (2026-11-30, D-056). Edoardo on the first, cut-paper round: the images
 * must be "MOLTO più serie. Serie, pulite, curate", like the creatives LinkedIn's B2B brands use;
 * on the second: "fin troppo puliti", then no gradient in the background, no italic, balanced
 * lines, the white logo all white, more images (infographics, charts, the suppliers' logos).
 * The approved templates now live in the `LinkedInPost` composition
 * (`compositions/linkedin/`); the lab draws its samples through the same view, two posts per
 * template (one per audience, each unique), and the page shows them in a LinkedIn feed.
 *   pnpm render:linkedin  ->  packages/video/out/lab/linkedin/
 */
export const LINKEDIN_LAB = LINKEDIN_POST;

interface Creative {
  id: string;
  audience: 'commercialisti' | 'pmi';
  post: string;
  slides: LinkedInSlide[];
}

/** The lab's samples, checked against the production schema: they can never drift apart. */
export const LINKEDIN_CREATIVES: Creative[] = content.creatives.map((c) => ({
  id: c.id,
  audience: c.audience as Creative['audience'],
  post: c.post,
  slides: c.slides.map((s) => LinkedInSlide.parse(s)),
}));

/** Every image of the lab in render order: frame n is LINKEDIN_FRAMES[n]. */
export const LINKEDIN_FRAMES = LINKEDIN_CREATIVES.flatMap((c) =>
  c.slides.map((slide, index) => ({ creative: c, slide, index })),
);

export const LinkedInLab: React.FC = () => {
  const frame = useCurrentFrame();
  const f = LINKEDIN_FRAMES[Math.min(frame, LINKEDIN_FRAMES.length - 1)]!;
  const total = f.creative.slides.length;
  return (
    <LinkedInSlideView
      slide={f.slide}
      index={f.index}
      folio={total > 1 ? `${f.index + 1} / ${total}` : undefined}
    />
  );
};
