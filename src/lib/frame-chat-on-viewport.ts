import { getChatDimensions } from "@/lib/chat-canvas-constants";
import { getViewportToFrameCanvasRect, type CanvasRect } from "@/lib/canvas-viewport";
import type { Chat } from "@/types/workspace";

export function getCanvasRectForChat(chat: Chat): CanvasRect {
  const { width, height } = getChatDimensions(chat);
  return {
    x: chat.canvasX,
    y: chat.canvasY,
    width,
    height,
  };
}

export function getViewportFrameForChat(
  viewportWidth: number,
  viewportHeight: number,
  originX: number,
  originY: number,
  chat: Chat,
) {
  return getViewportToFrameCanvasRect(
    viewportWidth,
    viewportHeight,
    originX,
    originY,
    getCanvasRectForChat(chat),
  );
}
