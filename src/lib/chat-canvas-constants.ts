import type { Chat } from "@/types/workspace";

export const CHAT_WINDOW_WIDTH = 420;
export const CHAT_WINDOW_HEIGHT = 680;

/** Older stored defaults — migrated to {@link CHAT_WINDOW_WIDTH} × {@link CHAT_WINDOW_HEIGHT}. */
export const LEGACY_CHAT_WINDOW_WIDTH = 300;
export const LEGACY_CHAT_WINDOW_HEIGHT = 420;
export const PREVIOUS_CHAT_WINDOW_WIDTH = 420;
export const PREVIOUS_CHAT_WINDOW_HEIGHT = 760;

export const CHAT_WINDOW_MIN_WIDTH = 280;
export const CHAT_WINDOW_MIN_HEIGHT = 400;
export const CHAT_WINDOW_MAX_WIDTH = 720;
export const CHAT_WINDOW_MAX_HEIGHT = 960;

/** Max on-screen width for the scrollable messages column inside canvas chat cards. */
export const CHAT_MESSAGES_MAX_WIDTH = 600;

export function getChatDimensions(chat: Chat): { width: number; height: number } {
  return {
    width: chat.canvasWidth ?? CHAT_WINDOW_WIDTH,
    height: chat.canvasHeight ?? CHAT_WINDOW_HEIGHT,
  };
}

export function clampChatWidth(width: number): number {
  return Math.min(CHAT_WINDOW_MAX_WIDTH, Math.max(CHAT_WINDOW_MIN_WIDTH, width));
}

export function clampChatHeight(height: number): number {
  return Math.min(CHAT_WINDOW_MAX_HEIGHT, Math.max(CHAT_WINDOW_MIN_HEIGHT, height));
}

export function clampChatDimensions(
  width: number,
  height: number,
): { width: number; height: number } {
  return {
    width: clampChatWidth(width),
    height: clampChatHeight(height),
  };
}

/** True when dimensions match a prior prototype default (not user-resized). */
export function isDefaultChatDimensions(width: number, height: number): boolean {
  if (width === LEGACY_CHAT_WINDOW_WIDTH && height === LEGACY_CHAT_WINDOW_HEIGHT) {
    return true;
  }
  if (width === PREVIOUS_CHAT_WINDOW_WIDTH && height === PREVIOUS_CHAT_WINDOW_HEIGHT) {
    return true;
  }
  if (width === CHAT_WINDOW_WIDTH && height === CHAT_WINDOW_HEIGHT) {
    return true;
  }
  return false;
}
