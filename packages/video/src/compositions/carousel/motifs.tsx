import {
  carouselFormats,
  contrast,
  paper,
  type CarouselFormat,
  type CutoutPalette,
} from '@reelkit/brand';
import { seededRandom, type CarouselKind } from '@reelkit/schema';
import { Blob, Frond, Kelp, StarBloom, WaveBand } from '../../lab/cutouts/motifs';
import { Cut, FROZEN } from './pieces';

/**
 * Organic motifs of a slide (cut paper as in the reels): one or two per kind, in the corners the
 * template leaves free, colors from the palette (all visible on its paper, D-026). The variant
 * and the colors come from seededRandom(postId, 'carousel', index); on TikTok a band of paper
 * above and below the content box gets its own motifs. `shift` moves the motifs of a word slide
 * down, under a body longer than two lines (a star covered the last line of a four-line body).
 */
export const SlideMotifs: React.FC<{
  postId: string;
  index: number;
  kind: CarouselKind;
  p: CutoutPalette;
  format: CarouselFormat;
  id: string;
  shift?: number;
}> = ({ postId, index, kind, p, format, id, shift = 0 }) => {
  const f = FROZEN;
  const { width: W, height: H, content: c } = carouselFormats[format];
  const cb = c.y + c.h;
  const rnd = seededRandom(postId, 'carousel', index);
  const variant = rnd() < 0.5 ? 0 : 1;
  // Bands and fronds may sit under text: they take the motif color farthest from the text color.
  // Stars and blobs take one of the others. Every motif color is visible on the paper (D-026).
  const [strong, mid, soft] = [...p.motifs].sort(
    (a, b) => contrast(b, p.text) - contrast(a, p.text),
  );
  // A band is a large piece of paper: never white (brand.md, no white background).
  const bandColor = [strong, mid, soft].find((c) => c && c !== paper.white) ?? strong!;
  const light = rnd() < 0.5 ? mid! : soft!;
  const other = light === mid ? soft! : mid!;
  const seed = `${postId}-${index}`;
  const band = (y: number, color: string) => (
    <WaveBand
      f={f}
      x={-40}
      y={y}
      width={W + 80}
      scallops={7}
      h={22}
      depth={H - y + 40}
      color={color}
    />
  );
  const byKind: Record<CarouselKind, React.ReactNode> = {
    cover:
      variant === 0 ? (
        <>
          <StarBloom
            f={f}
            x={W - 150}
            y={c.y + 220}
            r={150}
            points={11}
            color={light}
            seed={seed}
          />
          <Blob f={f} x={W + 90} y={cb + 70} r={130} color={other} seed={seed} />
        </>
      ) : (
        <>
          <StarBloom f={f} x={W - 130} y={c.y + 250} r={130} points={9} color={light} seed={seed} />
          <Blob f={f} x={-30} y={cb + 60} r={140} color={other} seed={seed} />
        </>
      ),
    points: band(cb + 44, bandColor),
    // The bottom right corner stays free on every kind: the Instagram page number sits there.
    word:
      variant === 0 ? (
        <>
          <Frond
            f={f}
            x={70}
            y={cb + 100 + shift}
            height={400}
            scale={1.15}
            rotate={-12}
            color={strong!}
            seed={seed}
          />
          <StarBloom
            f={f}
            x={W * 0.46}
            y={cb + 40 + shift}
            r={60}
            points={8}
            color={light}
            seed={seed}
          />
        </>
      ) : (
        <>
          <Frond
            f={f}
            x={W * 0.52}
            y={cb + 130 + shift}
            height={320}
            scale={1}
            rotate={8}
            color={strong!}
            seed={seed}
          />
          <StarBloom
            f={f}
            x={110}
            y={Math.min(cb - 30 + shift, H - 60)}
            r={70}
            points={8}
            color={light}
            seed={seed}
          />
        </>
      ),
    tags: (
      <>
        <Blob f={f} x={W - 100} y={c.y + 50} r={170} color={light} seed={seed} />
        <Frond
          f={f}
          x={70}
          y={cb + 100}
          height={360}
          scale={1.1}
          rotate={-12}
          color={strong!}
          seed={seed}
        />
      </>
    ),
    cta: (
      <>
        {band(cb + 46, bandColor)}
        <StarBloom f={f} x={W - 110} y={c.y + 40} r={70} points={9} color={light} seed={seed} />
      </>
    ),
  };
  return (
    <Cut id={`${id}motifs`} width={W} height={H}>
      {format === 'tiktok' && (
        <>
          <StarBloom f={f} x={W - 170} y={150} r={90} points={9} color={other} seed={`${seed}t`} />
          <Blob f={f} x={70} y={110} r={110} color={light} seed={`${seed}t`} />
          <Kelp f={f} x={W - 120} y={H + 20} height={360} width={50} color={light} />
        </>
      )}
      {byKind[kind]}
    </Cut>
  );
};
