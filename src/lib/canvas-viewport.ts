import {
  CANVAS_WHEEL_ZOOM_BASE,
  CANVAS_ZOOM_SENSITIVITY,
  clampCanvasZoom,
} from "@/lib/canvas-zoom";

export type CanvasPan = { x: number; y: number };

/** Pan offset that places the content origin comfortably in view. */
export function getInitialCanvasPan(
  viewportWidth: number,
  viewportHeight: number,
  originX: number,
  originY: number,
): CanvasPan {
  return {
    x: Math.round(viewportWidth * 0.12 - originX),
    y: Math.round(viewportHeight * 0.12 - originY),
  };
}

/** Zoom toward a point in viewport coordinates (origin top-left of viewport). */
export function zoomPanTowardPoint(
  pan: CanvasPan,
  zoom: number,
  nextZoom: number,
  pointX: number,
  pointY: number,
): CanvasPan {
  const clamped = clampCanvasZoom(nextZoom);
  if (clamped === zoom) return pan;

  const worldX = (pointX - pan.x) / zoom;
  const worldY = (pointY - pan.y) / zoom;
  return {
    x: pointX - worldX * clamped,
    y: pointY - worldY * clamped,
  };
}

/** Map wheel delta to a new zoom level (cursor-anchored zoom uses this with zoomPanTowardPoint). */
export function zoomFromWheelDelta(currentZoom: number, deltaY: number): number {
  const scale = Math.pow(CANVAS_WHEEL_ZOOM_BASE, -deltaY * CANVAS_ZOOM_SENSITIVITY);
  return clampCanvasZoom(currentZoom * scale);
}

export function viewportPointFromClient(
  viewport: HTMLElement,
  clientX: number,
  clientY: number,
): { x: number; y: number } {
  const rect = viewport.getBoundingClientRect();
  return {
    x: clientX - rect.left,
    y: clientY - rect.top,
  };
}

export const CANVAS_FRAME_PADDING = 48;
/** Extra bottom inset so framed chats clear the floating toolbar. */
export const CANVAS_FRAME_BOTTOM_INSET = 80;

export type CanvasRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/**
 * Pan and zoom that frame a canvas-space rect (chat `canvasX` / `canvasY`) in the viewport.
 */
export function getViewportToFrameCanvasRect(
  viewportWidth: number,
  viewportHeight: number,
  originX: number,
  originY: number,
  rect: CanvasRect,
  options?: { padding?: number; bottomInset?: number; maxZoom?: number },
): { pan: CanvasPan; zoom: number } {
  const padding = options?.padding ?? CANVAS_FRAME_PADDING;
  const bottomInset = options?.bottomInset ?? CANVAS_FRAME_BOTTOM_INSET;
  const maxZoom = options?.maxZoom ?? 1;

  const innerWidth = Math.max(1, viewportWidth - padding * 2);
  const innerHeight = Math.max(1, viewportHeight - padding - bottomInset);

  const fitZoom = Math.min(innerWidth / rect.width, innerHeight / rect.height, maxZoom);
  const zoom = clampCanvasZoom(fitZoom);

  return {
    zoom,
    pan: panToCenterCanvasRect(
      viewportWidth,
      viewportHeight,
      originX,
      originY,
      zoom,
      rect,
    ),
  };
}

/** Pan so a canvas-space rect is centered in the viewport at a given zoom. */
export function panToCenterCanvasRect(
  viewportWidth: number,
  viewportHeight: number,
  originX: number,
  originY: number,
  zoom: number,
  rect: CanvasRect,
): CanvasPan {
  const centerX = originX + rect.x + rect.width / 2;
  const centerY = originY + rect.y + rect.height / 2;

  return {
    x: Math.round(viewportWidth / 2 - centerX * zoom),
    y: Math.round(viewportHeight / 2 - centerY * zoom),
  };
}

/** Scrollable chat messages region inside a canvas chat card. */
export function findChatMessagesScroller(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const scroller = target.closest("[data-chat-messages-scroll]");
  return scroller instanceof HTMLElement ? scroller : null;
}

export function chatMessagesScrollerHasOverflow(scroller: HTMLElement): boolean {
  return (
    scroller.scrollHeight > scroller.clientHeight ||
    scroller.scrollWidth > scroller.clientWidth
  );
}

function findChatCardFromTarget(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const card = target.closest("[data-chat-card-id]");
  return card instanceof HTMLElement ? card : null;
}

function isSelectedChatCard(card: HTMLElement): boolean {
  return card.hasAttribute("data-chat-card-selected");
}

/** Let the selected chat's message list consume wheel scroll instead of panning the canvas. */
export function shouldDelegateWheelToChatMessages(event: WheelEvent): boolean {
  if (event.ctrlKey || event.metaKey) return false;
  const scroller = findChatMessagesScroller(event.target);
  if (!scroller) return false;
  const card = findChatCardFromTarget(scroller);
  if (!card || !isSelectedChatCard(card)) return false;
  return chatMessagesScrollerHasOverflow(scroller);
}

/** True when the pointer hit the canvas backdrop, not a chat card or chrome control. */
export function isCanvasBackgroundPointerTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return !target.closest("[data-canvas-item], [data-canvas-chrome], [data-thread-space]");
}

/** Map a viewport-local point to world coordinates inside the canvas content origin. */
export function viewportPointToWorld(
  viewportPoint: { x: number; y: number },
  pan: CanvasPan,
  zoom: number,
  originX: number,
  originY: number,
): { x: number; y: number } {
  return {
    x: (viewportPoint.x - pan.x) / zoom - originX,
    y: (viewportPoint.y - pan.y) / zoom - originY,
  };
}
