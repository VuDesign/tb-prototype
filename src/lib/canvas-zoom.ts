export const CANVAS_ZOOM_MIN = 0.35;
export const CANVAS_ZOOM_MAX = 2;
export const CANVAS_ZOOM_STEP = 0.12;
/** Wheel zoom base per delta unit; tuned with sensitivity factor below. */
export const CANVAS_WHEEL_ZOOM_BASE = 1.0015;
/** 1.5 = 50% more zoom change per scroll than default. */
export const CANVAS_ZOOM_SENSITIVITY = 1.5;

export function clampCanvasZoom(zoom: number): number {
  return Math.min(CANVAS_ZOOM_MAX, Math.max(CANVAS_ZOOM_MIN, zoom));
}

/** Largest on-screen font size for canvas chat cards (at zoom ≥ 1). */
export const CHAT_CARD_MAX_FONT_PX = 14;

/** On-screen card height as a fraction of the canvas viewport when zoomed in. */
export const CHAT_CARD_ZOOMED_VIEWPORT_HEIGHT_RATIO = 0.95;

/** Max on-screen width for canvas chat cards when zoomed in. */
export const CHAT_CARD_ZOOMED_MAX_WIDTH_PX = 920;

type ChatCardZoomCompensationOptions = {
  viewportHeight?: number;
};

/**
 * Size canvas chat cards in world units so one canvas scale(zoom) yields the
 * target on-screen size, with {@link chromeZoom} counter-scaling inner content
 * via CSS zoom (sharp text — no nested transform: scale).
 */
export function getChatCardZoomCompensation(
  zoom: number,
  width: number,
  height: number,
  options?: ChatCardZoomCompensationOptions,
): {
  /** Shell size in canvas world units (before board scale). */
  width: number;
  height: number;
  /** Counter-zoom applied to inner chrome for sharp text. */
  chromeZoom?: number;
  /** Layout size for chrome before zoom — equals on-screen card size in px. */
  chromeWidth?: number;
  chromeHeight?: number;
} {
  if (zoom <= 1) {
    return { width, height };
  }

  const viewportHeight = options?.viewportHeight ?? 0;
  const maxScreenHeight =
    viewportHeight > 0
      ? viewportHeight * CHAT_CARD_ZOOMED_VIEWPORT_HEIGHT_RATIO
      : height * zoom;

  const zoomHeightCap = maxScreenHeight / height;
  const screenHeight =
    zoom <= zoomHeightCap ? height * zoom : maxScreenHeight;
  const screenWidth = Math.min(width * zoom, CHAT_CARD_ZOOMED_MAX_WIDTH_PX);
  const roundedScreenWidth = Math.round(screenWidth);
  const roundedScreenHeight = Math.round(screenHeight);

  return {
    width: Math.round(roundedScreenWidth / zoom),
    height: Math.round(roundedScreenHeight / zoom),
    chromeZoom: 1 / zoom,
    chromeWidth: roundedScreenWidth,
    chromeHeight: roundedScreenHeight,
  };
}
