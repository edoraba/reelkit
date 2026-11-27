import { templateTitle, wrapTitle } from '@reelkit/brand';
import type { CtaSlide } from '@reelkit/schema';
import { Logotype, Mascot, Sheet, Text, TitleLines } from '../pieces';
import { accentOn, type TemplateProps } from './shared';

const SITE = 'refattura.it';
const CARD = { w: 760, h: 220, logo: 620 } as const;

/**
 * Call to action: the logotype on a white card (brand.md: only on white paper), the title,
 * "refattura.it" in DM Mono, the save line, the mascot waving at the bottom right. Lab slide 6.
 */
export const Cta: React.FC<TemplateProps<CtaSlide>> = ({ slide, p, format, cw, ch, id }) => {
  const t = templateTitle.cta;
  const lines = wrapTitle(slide.title, t.size, cw * t.width, slide.highlight);
  const titleTop = 420;
  const siteTop = titleTop + lines.length * t.size * 1.02 + 50;
  return (
    <>
      <Sheet id={`${id}logo`} x={0} y={90} w={Math.min(CARD.w, cw - 40)} h={CARD.h} tilt={-2.5}>
        <Logotype x={70} y={(CARD.h - (CARD.logo * 133) / 702) / 2} width={CARD.logo} />
      </Sheet>
      <TitleLines
        lines={lines}
        highlight={slide.highlight}
        p={p}
        size={t.size}
        x={0}
        y={titleTop}
      />
      <Text x={0} y={siteTop} size={64} font="mono" color={accentOn(p)}>
        {SITE}
      </Text>
      {slide.save && (
        <Text
          x={0}
          y={siteTop + 96}
          width={520}
          size={30}
          font="mono"
          color={p.text}
          style={{ letterSpacing: '0.04em' }}
        >
          {slide.save}
        </Text>
      )}
      <Mascot
        id={`${id}mascot`}
        // On TikTok the waving arm must stay out of the right column of buttons.
        x={format === 'tiktok' ? cw - 200 : cw - 170}
        feet={ch + 2}
        width={360}
        pose="wave"
        p={p}
        eyes="happy"
      />
    </>
  );
};
