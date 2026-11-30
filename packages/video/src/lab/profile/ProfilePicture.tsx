import { cutoutPalette, paper } from '@reelkit/brand';
import { AbsoluteFill } from 'remotion';
import { LogoMark } from '../../brand/LogoMark';
import { Mascot, Slide } from '../../compositions/carousel/pieces';

/**
 * Profile picture of the Instagram and TikTok accounts (1080x1080; both apps crop it to a
 * circle and show it as small as 32 px in the feed). Three proposals, `icona` chosen (D-054):
 * - icona: the two-tone logo mark of the site icon on sheet white paper
 * - blu: the logo mark in white and sky on the Blu paper
 * - mascotte: the mascot waving on the Blu paper, cropped at the waist
 * The logo mark stays crisp (no scissor edge): it is the brand mark, not a cut-out.
 *   pnpm exec remotion still ProfilePicture out/lab/profile/icona.png --props='{"variant":"icona"}'
 */
export const PROFILE_PICTURE = { width: 1080, height: 1080 } as const;

export type ProfileVariant = 'icona' | 'blu' | 'mascotte';

// A type alias, not an interface: Remotion needs props assignable to Record<string, unknown>.
export type ProfilePictureProps = {
  variant: ProfileVariant;
};

const S = PROFILE_PICTURE.width;
/** Side of the logo mark's 100x100 box: inside the circle crop with room around it. */
const MARK = 560;

const Mark: React.FC<{ ring: string; ink: string }> = ({ ring, ink }) => {
  const scale = MARK / 100;
  // LogoMark places the ring center (43.5, 56.5) at x, y: shift it so the 100x100 box is centered.
  const x = S / 2 + (43.5 - 50) * scale;
  const y = S / 2 + (56.5 - 50) * scale;
  return (
    <svg width={S} height={S} style={{ position: 'absolute', left: 0, top: 0 }}>
      <LogoMark x={x} y={y} scale={scale} ring={ring} ink={ink} />
    </svg>
  );
};

export const ProfilePicture: React.FC<ProfilePictureProps> = ({ variant }) => {
  const blu = cutoutPalette('blu');
  if (variant === 'icona') {
    return (
      <AbsoluteFill>
        <Slide bg={paper.white} id="pp" width={S} height={S} grain={0.1}>
          <Mark ring={paper.sky} ink={paper.blue} />
        </Slide>
      </AbsoluteFill>
    );
  }
  if (variant === 'blu') {
    return (
      <AbsoluteFill>
        <Slide bg={paper.blue} id="pp" width={S} height={S}>
          <Mark ring={paper.sky} ink={paper.white} />
        </Slide>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      <Slide bg={paper.blue} id="pp" width={S} height={S}>
        <Mascot id="ppm" x={S / 2} feet={S + 60} width={900} pose="wave" p={blu} eyes="happy" />
      </Slide>
    </AbsoluteFill>
  );
};
