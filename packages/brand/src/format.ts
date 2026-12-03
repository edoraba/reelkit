/** Output formats. */
export const formats = {
  reel: { width: 1080, height: 1920, fps: 30 },
  cover: { width: 1080, height: 1920 },
  carousel: { width: 1080, height: 1350 },
} as const;

/**
 * Safe zones of the 1080x1920 reel, in px from each edge: Instagram and TikTok draw their UI
 * (header, caption, buttons) over these areas. No text or sticker may enter them.
 * Draft values, to be checked against real screenshots of the app.
 */
export const safeZone = {
  top: 250,
  bottom: 480,
  left: 64,
  right: 150,
} as const;

/**
 * Center area that survives the profile grid crop (3:4 in the middle of the 9:16 cover).
 * 1080x1440 centered vertically: y from 240 to 1680.
 */
export const gridCrop = {
  top: 240,
  bottom: 1680,
} as const;

/**
 * The 4:5 band of the 9:16 frame cut for an ad's copy for Meta's feeds (D-059): y 320 to 1670,
 * 35 px below the center (285), so the mascot's feet and sticker border (down to y 1644) stay
 * inside; the headline (from y 480) keeps 160 px above it.
 */
export const feedCrop = {
  width: 1080,
  height: 1350,
  top: 320,
} as const;
