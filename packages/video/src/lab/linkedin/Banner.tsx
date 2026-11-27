import { cutoutPalette, paper, wrapTitle } from '@reelkit/brand';
import { AbsoluteFill } from 'remotion';
import { accentOn } from '../../compositions/carousel/kinds/shared';
import { Cut, FROZEN, Mascot, Slide, Text, TitleLines } from '../../compositions/carousel/pieces';
import { Blob, StarBloom, WaveBand } from '../cutouts/motifs';

/**
 * Cover of Refattura's LinkedIn page (1128x191, drawn at twice the size and scaled down): the
 * Blu paper, the tagline with "autofatture" on the cut-paper label, refattura.it, the mascot
 * waving on the right. LinkedIn lays the page logo over the bottom left corner on desktop and
 * crops the sides on phones, so the text sits right of center and the left corner holds only
 * a motif at the top.
 *   pnpm exec remotion still LinkedInBanner out/linkedin/banner@2x.png (from packages/video)
 */
export const LINKEDIN_BANNER = { width: 2256, height: 382 } as const;

const TAGLINE = 'Le autofatture delle fatture estere, dal PDF al tuo gestionale';
const HIGHLIGHT = 'autofatture';
const SIZE = 70;
/** The text block: right of the logo's corner, left of the mascot. */
const TEXT = { x: 600, width: 1300 } as const;

export const LinkedInBanner: React.FC = () => {
  const { width: W, height: H } = LINKEDIN_BANNER;
  const p = cutoutPalette('blu');
  const lines = wrapTitle(TAGLINE, SIZE, TEXT.width, HIGHLIGHT);
  const block = lines.length * SIZE * 1.02 + 24 + 44;
  const top = (H - block) / 2;
  return (
    <AbsoluteFill>
      <Slide bg={p.bg} id="li" width={W} height={H}>
        <Cut id="lim" width={W} height={H}>
          <StarBloom f={FROZEN} x={150} y={92} r={70} points={9} color={paper.lavender} seed="li" />
          <Blob f={FROZEN} x={W - 40} y={40} r={120} color={paper.navy} seed="li" />
          <WaveBand
            f={FROZEN}
            x={-40}
            y={H - 40}
            width={W + 80}
            scallops={11}
            h={14}
            depth={80}
            color={paper.sky}
          />
        </Cut>
        <TitleLines lines={lines} highlight={HIGHLIGHT} p={p} size={SIZE} x={TEXT.x} y={top} />
        <Text
          x={TEXT.x}
          y={top + lines.length * SIZE * 1.02 + 24}
          size={40}
          font="mono"
          color={accentOn(p)}
        >
          refattura.it
        </Text>
        <Mascot id="limascot" x={W - 250} feet={H - 8} width={210} pose="wave" p={p} eyes="happy" />
      </Slide>
    </AbsoluteFill>
  );
};
