import { headlineFamily, karaokeLine, type CutoutPalette } from '@reelkit/brand';
import { useCurrentFrame } from 'remotion';

/** Words shown together. */
const GROUP = 3;

/**
 * The spoken text above the app window (D-038): 2 to 4 words at a time, the current word
 * marked, so the voice stays readable while the app takes the frame. Frames are relative to
 * the headline sequence, like RevealText.
 */
export const KaraokeLine: React.FC<{
  words: Array<{ text: string; at: number }>;
  p: CutoutPalette;
}> = ({ words, p }) => {
  const frame = useCurrentFrame();
  let current = -1;
  words.forEach((w, i) => {
    if (w.at <= frame) current = i;
  });
  if (current < 0) return null;
  // Groups of three; a last group of one joins the previous one (2 to 4 words on screen).
  let start = Math.floor(current / GROUP) * GROUP;
  if (words.length - start === 1 && start > 0) start -= GROUP;
  const end =
    words.length - (start + GROUP) === 1 ? words.length : Math.min(words.length, start + GROUP);
  // One line only: long words shrink the type (about 0.52 em per character of Sour Gummy).
  const chars = words.slice(start, end).reduce((n, w) => n + w.text.length + 1, 0);
  const size = Math.min(karaokeLine.size, Math.floor(834 / (chars * 0.52)));
  return (
    <div
      style={{
        position: 'absolute',
        top: karaokeLine.y + (karaokeLine.size - size),
        whiteSpace: 'nowrap',
        left: 96,
        right: 150,
        fontFamily: headlineFamily,
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1.05,
        letterSpacing: '-0.01em',
        color: p.text,
      }}
    >
      {words.slice(start, end).map((w, i) => {
        const index = start + i;
        const on = index === current;
        return (
          <span
            key={index}
            style={{
              display: 'inline-block',
              marginRight: '0.28em',
              opacity: index <= current ? 1 : 0.35,
              padding: on ? '0 0.12em' : undefined,
              borderRadius: 10,
              background: on ? p.highlight.color : 'transparent',
              color: on ? (p.highlight.text ?? p.text) : p.text,
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};
