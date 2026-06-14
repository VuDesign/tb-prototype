import { threadHasBranchOutline } from "@/lib/thread-group-layout";
import { getChatDisplayTitle, getThreadDisplayTitle } from "@/lib/workspace-labels";
import type { Chat, Canvas, Thread } from "@/types/workspace";
export type ThreadNavGlyphVariant = "chat" | "thread";

function sortIndexFromTitle(title: string): number {
  const match = title.match(/(\d+)/);
  return match ? Number.parseInt(match[1], 10) : 0;
}

export function chatSortIndex(chat: Chat): number {
  return sortIndexFromTitle(chat.title);
}

export function getCanvasesForSpaceSorted(canvases: Canvas[], spaceId: string): Canvas[] {
  return canvases
    .filter((c) => c.spaceId === spaceId)
    .sort((a, b) => sortIndexFromTitle(a.title) - sortIndexFromTitle(b.title));
}

export function getThreadsForCanvasSorted(threads: Thread[], canvasId: string): Thread[] {
  return threads
    .filter((t) => t.canvasId === canvasId)
    .sort((a, b) => sortIndexFromTitle(a.title) - sortIndexFromTitle(b.title));
}

export function getChatsForThreadSorted(chats: Chat[], threadId: string): Chat[] {
  return chats
    .filter((c) => c.threadId === threadId)
    .sort((a, b) => chatSortIndex(a) - chatSortIndex(b));
}

export function getThreadsForSpaceSorted(threads: Thread[], spaceId: string): Thread[] {
  return threads
    .filter((t) => t.spaceId === spaceId)
    .sort((a, b) => sortIndexFromTitle(a.title) - sortIndexFromTitle(b.title));
}

export function isThreadBranched(threadChats: Chat[]): boolean {
  return threadHasBranchOutline(threadChats);
}

export function getThreadNavPresentation(
  thread: Thread,
  chats: Chat[],
): { label: string; variant: ThreadNavGlyphVariant } {
  const threadChats = getChatsForThreadSorted(chats, thread.id);
  if (isThreadBranched(threadChats)) {
    return { label: getThreadDisplayTitle(thread), variant: "thread" };
  }
  const solo = threadChats[0];
  return {
    label: solo ? getChatDisplayTitle(solo) : getThreadDisplayTitle(thread),
    variant: "chat",
  };
}
