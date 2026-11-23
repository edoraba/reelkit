import { appWindow } from '@reelkit/brand';

/**
 * Geometry of the product scene (D-038): each state is laid out at the app's CSS sizes on a
 * canvas of CANVAS px and drawn at SCALE in the app window of the frame, so 14 px of app text
 * becomes 28 px on a 1080 px wide reel.
 */
export const SCALE = 2;
export const CANVAS = { w: appWindow.w / SCALE, h: appWindow.h / SCALE } as const;
