import type { Canvas, Chat, Thread } from "@/types/workspace";

export const DEFAULT_CANVAS_TITLE = "Untitled canvas";
export const DEFAULT_THREAD_TITLE = "Untitled thread";
export const DEFAULT_CHAT_TITLE = "Untitled chat";

const LEGACY_CANVAS_TITLES = new Set(["Untitled cluster", "Untitled canvas"]);

export function normalizeCanvasTitle(title: string): string {
  return LEGACY_CANVAS_TITLES.has(title) ? DEFAULT_CANVAS_TITLE : title;
}

export function getCanvasDisplayTitle(canvas: Canvas): string {
  return normalizeCanvasTitle(canvas.title);
}

export function getThreadDisplayTitle(thread: Thread): string {
  return thread.title?.trim() || DEFAULT_THREAD_TITLE;
}

export function getChatDisplayTitle(chat: Chat): string {
  return chat.title?.trim() || DEFAULT_CHAT_TITLE;
}
