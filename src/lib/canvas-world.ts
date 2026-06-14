import { getChatDimensions } from "@/lib/chat-canvas-constants";
import type { Chat, Canvas, Thread } from "@/types/workspace";

/** Content inset inside the world — empty grid to pan through on all sides. */
export const CANVAS_WORLD_ORIGIN_X = 480;
export const CANVAS_WORLD_ORIGIN_Y = 360;

export const CANVAS_WORLD_MIN_WIDTH = 2800;
export const CANVAS_WORLD_MIN_HEIGHT = 2000;
export const CANVAS_WORLD_PADDING = 480;

export const CANVAS_CARD_WIDTH = 256;
export const CANVAS_CARD_HEIGHT = 72;

export function findCanvasAtPoint(
  canvases: Canvas[],
  point: { x: number; y: number },
): Canvas | undefined {
  return canvases.find(
    (canvas) =>
      point.x >= canvas.canvasX &&
      point.x <= canvas.canvasX + CANVAS_CARD_WIDTH &&
      point.y >= canvas.canvasY &&
      point.y <= canvas.canvasY + CANVAS_CARD_HEIGHT,
  );
}

/** Active canvas page (canvas) for placement — set from the sidebar, not hit-tested on the world. */
export function resolvePlacementCanvasId(
  _canvases: Canvas[],
  preferredCanvasId: string | null,
): string | null {
  if (preferredCanvasId) return preferredCanvasId;
  return null;
}

export function resolvePlacementThreadId(
  threads: Thread[],
  canvases: Canvas[],
  point: { x: number; y: number },
  preferredCanvasId: string | null,
  preferredThreadId: string | null,
): string | null {
  if (preferredThreadId && threads.some((t) => t.id === preferredThreadId)) {
    return preferredThreadId;
  }

  const canvasThreads = preferredCanvasId
    ? threads.filter((t) => t.canvasId === preferredCanvasId)
    : [];

  if (canvasThreads.length === 1) {
    return canvasThreads[0].id;
  }

  const hitCanvas = findCanvasAtPoint(canvases, point);
  if (hitCanvas) {
    const threadsOnCanvas = threads.filter((t) => t.canvasId === hitCanvas.id);
    if (threadsOnCanvas.length === 1) {
      return threadsOnCanvas[0].id;
    }
    if (preferredThreadId && threadsOnCanvas.some((t) => t.id === preferredThreadId)) {
      return preferredThreadId;
    }
    return threadsOnCanvas[0]?.id ?? null;
  }

  if (threads.length === 1) {
    return threads[0].id;
  }

  return null;
}

export type CanvasWorldSize = {
  width: number;
  height: number;
};

export function computeCanvasWorldSize(chats: Chat[], spaceId?: string): CanvasWorldSize {
  let contentRight = 400;
  let contentBottom = 300;

  const inSpace = spaceId ? chats.filter((c) => c.spaceId === spaceId) : chats;

  for (const chat of inSpace) {
    const { width, height } = getChatDimensions(chat);
    contentRight = Math.max(contentRight, chat.canvasX + width);
    contentBottom = Math.max(contentBottom, chat.canvasY + height);
  }

  return {
    width: Math.max(
      CANVAS_WORLD_MIN_WIDTH,
      CANVAS_WORLD_ORIGIN_X + contentRight + CANVAS_WORLD_PADDING,
    ),
    height: Math.max(
      CANVAS_WORLD_MIN_HEIGHT,
      CANVAS_WORLD_ORIGIN_Y + contentBottom + CANVAS_WORLD_PADDING,
    ),
  };
}
