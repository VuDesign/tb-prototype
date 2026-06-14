import { getChatDimensions } from "@/lib/chat-canvas-constants";
import type { Chat, Canvas, Thread } from "@/types/workspace";

export function getThreadLayoutAnchor(
  thread: Thread,
  canvas: Canvas,
): { x: number; y: number } {
  return {
    x: thread.canvasX ?? canvas.canvasX,
    y: thread.canvasY ?? canvas.canvasY,
  };
}

export const THREAD_GROUP_PADDING = 24;
export const THREAD_GROUP_HEADER_HEIGHT = 44;
export const THREAD_GROUP_LABEL_GAP = 8;
export const THREAD_GROUP_LABEL_HEIGHT = 20;
export const THREAD_GROUP_INNER_PADDING = 16;

export type ThreadGroupLayout = {
  left: number;
  top: number;
  width: number;
  height: number;
  contentMinX: number;
  contentMinY: number;
  innerWidth: number;
  innerHeight: number;
};

/** True when the thread is a branched thread (not a lone chat on the canvas). */
export function threadHasBranchOutline(chats: Chat[]): boolean {
  return chats.length > 1 && chats.some((chat) => chat.parentChatId != null);
}

/** Bounding box around chats on the canvas (no header, no anchor). */
export function computeChatsBoundingLayout(chats: Chat[]): ThreadGroupLayout | null {
  if (chats.length === 0) return null;

  let contentMinX = Infinity;
  let contentMinY = Infinity;
  let contentMaxX = -Infinity;
  let contentMaxY = -Infinity;

  for (const chat of chats) {
    const { width, height } = getChatDimensions(chat);
    contentMinX = Math.min(contentMinX, chat.canvasX);
    contentMinY = Math.min(contentMinY, chat.canvasY);
    contentMaxX = Math.max(contentMaxX, chat.canvasX + width);
    contentMaxY = Math.max(contentMaxY, chat.canvasY + height);
  }

  const innerWidth = contentMaxX - contentMinX + THREAD_GROUP_INNER_PADDING * 2;
  const innerHeight = contentMaxY - contentMinY + THREAD_GROUP_INNER_PADDING * 2;

  return {
    left: contentMinX - THREAD_GROUP_INNER_PADDING - THREAD_GROUP_PADDING,
    top: contentMinY - THREAD_GROUP_INNER_PADDING - THREAD_GROUP_PADDING,
    width: innerWidth + THREAD_GROUP_PADDING * 2,
    height: innerHeight + THREAD_GROUP_PADDING * 2,
    contentMinX,
    contentMinY,
    innerWidth,
    innerHeight,
  };
}

export function computeThreadGroupLayout(
  anchorX: number,
  anchorY: number,
  chats: Chat[],
  options?: { includeHeader?: boolean },
): ThreadGroupLayout {
  const includeHeader = options?.includeHeader ?? true;
  const headerHeight = includeHeader ? THREAD_GROUP_HEADER_HEIGHT : 0;

  let contentMinX = anchorX;
  let contentMinY = anchorY;
  let contentMaxX = anchorX;
  let contentMaxY = anchorY;

  for (const chat of chats) {
    const { width, height } = getChatDimensions(chat);
    contentMinX = Math.min(contentMinX, chat.canvasX);
    contentMinY = Math.min(contentMinY, chat.canvasY);
    contentMaxX = Math.max(contentMaxX, chat.canvasX + width);
    contentMaxY = Math.max(contentMaxY, chat.canvasY + height);
  }

  const innerWidth = contentMaxX - contentMinX + THREAD_GROUP_INNER_PADDING * 2;
  const innerHeight = contentMaxY - contentMinY + THREAD_GROUP_INNER_PADDING * 2;

  return {
    left: contentMinX - THREAD_GROUP_INNER_PADDING - THREAD_GROUP_PADDING,
    top: contentMinY - THREAD_GROUP_INNER_PADDING - THREAD_GROUP_PADDING - headerHeight,
    width: innerWidth + THREAD_GROUP_PADDING * 2,
    height: headerHeight + innerHeight + THREAD_GROUP_PADDING * 2,
    contentMinX,
    contentMinY,
    innerWidth,
    innerHeight,
  };
}

export function chatPositionInThreadGroup(
  chat: Chat,
  layout: ThreadGroupLayout,
): { left: number; top: number } {
  return {
    left: chat.canvasX - layout.contentMinX + THREAD_GROUP_INNER_PADDING,
    top: chat.canvasY - layout.contentMinY + THREAD_GROUP_INNER_PADDING,
  };
}

export function canvasCoordsFromThreadGroupLocal(
  localX: number,
  localY: number,
  layout: ThreadGroupLayout,
): { x: number; y: number } {
  return {
    x: localX + layout.contentMinX - THREAD_GROUP_INNER_PADDING,
    y: localY + layout.contentMinY - THREAD_GROUP_INNER_PADDING,
  };
}

export function threadGroupArrowOrigin(layout: ThreadGroupLayout): { x: number; y: number } {
  return {
    x: layout.contentMinX - THREAD_GROUP_INNER_PADDING,
    y: layout.contentMinY - THREAD_GROUP_INNER_PADDING,
  };
}

/** Label row sitting directly above the dashed thread frame (canvas coordinates). */
export function getThreadGroupLabelLayout(layout: ThreadGroupLayout) {
  const frameTop = layout.top + THREAD_GROUP_PADDING;
  return {
    left: layout.left + THREAD_GROUP_PADDING,
    top: frameTop - THREAD_GROUP_LABEL_GAP - THREAD_GROUP_LABEL_HEIGHT,
    width: layout.innerWidth,
    height: THREAD_GROUP_LABEL_HEIGHT,
    frameTop,
  };
}
