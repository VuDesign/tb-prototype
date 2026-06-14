import {
  CHAT_WINDOW_MIN_HEIGHT,
  CHAT_WINDOW_MIN_WIDTH,
  getChatDimensions,
} from "@/lib/chat-canvas-constants";
import { getChatsForThreadSorted } from "@/lib/chat-thread-utils";
import type { Chat } from "@/types/workspace";

/** Minimum gap between chat box edges (px). */
export const CHAT_BOX_MARGIN = 24;

export type ChatRect = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export function chatToRect(chat: Chat): ChatRect {
  const { width, height } = getChatDimensions(chat);
  return {
    id: chat.id,
    x: chat.canvasX,
    y: chat.canvasY,
    width,
    height,
  };
}

function inflatedBounds(rect: ChatRect, margin: number) {
  return {
    left: rect.x - margin,
    top: rect.y - margin,
    right: rect.x + rect.width + margin,
    bottom: rect.y + rect.height + margin,
  };
}

export function chatRectsOverlap(a: ChatRect, b: ChatRect, margin = CHAT_BOX_MARGIN): boolean {
  if (a.id === b.id) return false;
  const A = inflatedBounds(a, margin);
  const B = inflatedBounds(b, margin);
  return A.left < B.right && B.left < A.right && A.top < B.bottom && B.top < A.bottom;
}

function pushApart(moving: ChatRect, other: ChatRect, margin: number): ChatRect {
  const A = inflatedBounds(moving, margin);
  const B = inflatedBounds(other, margin);

  const overlapX = Math.min(A.right - B.left, B.right - A.left);
  const overlapY = Math.min(A.bottom - B.top, B.bottom - A.top);

  if (overlapX <= 0 || overlapY <= 0) {
    return moving;
  }

  const centerAX = moving.x + moving.width / 2;
  const centerBX = other.x + other.width / 2;
  const centerAY = moving.y + moving.height / 2;
  const centerBY = other.y + other.height / 2;

  if (overlapX < overlapY) {
    if (centerAX < centerBX) {
      return { ...moving, x: moving.x - overlapX };
    }
    return { ...moving, x: moving.x + overlapX };
  }

  if (centerAY < centerBY) {
    return { ...moving, y: moving.y - overlapY };
  }
  return { ...moving, y: moving.y + overlapY };
}

function resolveRectAgainstOthers(
  rect: ChatRect,
  others: ChatRect[],
  margin = CHAT_BOX_MARGIN,
): ChatRect {
  let resolved = { ...rect };
  const maxPasses = 24;

  for (let pass = 0; pass < maxPasses; pass++) {
    let moved = false;
    for (const other of others) {
      if (chatRectsOverlap(resolved, other, margin)) {
        resolved = pushApart(resolved, other, margin);
        moved = true;
      }
    }
    if (!moved) break;
  }

  return resolved;
}

export function resolveChatPosition(
  moving: Chat,
  x: number,
  y: number,
  others: Chat[],
): { x: number; y: number } {
  const { width, height } = getChatDimensions(moving);
  const rect = resolveRectAgainstOthers(
    { id: moving.id, x, y, width, height },
    others.filter((c) => c.id !== moving.id).map(chatToRect),
  );
  return { x: rect.x, y: rect.y };
}

export function resolveChatPlacement(
  moving: Chat,
  x: number,
  y: number,
  width: number,
  height: number,
  others: Chat[],
): { x: number; y: number; width: number; height: number } {
  const otherRects = others.filter((c) => c.id !== moving.id).map(chatToRect);
  let rect: ChatRect = { id: moving.id, x, y, width, height };

  rect = resolveRectAgainstOthers(rect, otherRects);

  while (
    otherRects.some((other) => chatRectsOverlap(rect, other)) &&
    (rect.width > CHAT_WINDOW_MIN_WIDTH || rect.height > CHAT_WINDOW_MIN_HEIGHT)
  ) {
    rect = {
      ...rect,
      width: Math.max(CHAT_WINDOW_MIN_WIDTH, rect.width - 8),
      height: Math.max(CHAT_WINDOW_MIN_HEIGHT, rect.height - 8),
    };
    rect = resolveRectAgainstOthers(rect, otherRects);
  }

  return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
}

/** Ensure every chat in a thread respects margin spacing (e.g. after layout migration). */
export function enforceThreadChatSpacing(chats: Chat[], threadId: string): Chat[] {
  const sorted = getChatsForThreadSorted(chats, threadId);
  if (sorted.length === 0) return chats;

  const byId = new Map(chats.map((chat) => [chat.id, chat]));

  for (let pass = 0; pass < sorted.length * 2; pass++) {
    for (const chat of sorted) {
      const current = byId.get(chat.id)!;
      const others = sorted
        .filter((c) => c.id !== chat.id)
        .map((c) => byId.get(c.id)!);
      const { x, y } = resolveChatPosition(current, current.canvasX, current.canvasY, others);
      byId.set(chat.id, { ...current, canvasX: x, canvasY: y });
    }
  }

  return chats.map((chat) => byId.get(chat.id) ?? chat);
}
