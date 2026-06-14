import {
  CHAT_WINDOW_HEIGHT,
  CHAT_WINDOW_WIDTH,
} from "@/lib/chat-canvas-constants";
import { CHAT_BRANCH_SPEC, chatPositionFromThread } from "@/lib/chat-branch-layout";
import { chatSortIndex } from "@/lib/chat-thread-utils";
import { canvasPositionForIndex } from "@/lib/canvas-layout";
import type { Chat } from "@/types/workspace";

export const THREAD_INITIAL_CHAT_COUNT = 5;

const MOCK_DELAY_MS = 400;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nowIso(): string {
  return new Date().toISOString();
}

export class ChatCreationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChatCreationError";
  }
}

export function buildChatsForThread(
  projectId: string,
  spaceId: string,
  threadId: string,
  createdBy: string,
  existingChats: Chat[],
  threadCanvasX: number,
  threadCanvasY: number,
  targetCount = THREAD_INITIAL_CHAT_COUNT,
): Chat[] {
  const sortedExisting = existingChats
    .filter((c) => c.threadId === threadId)
    .sort((a, b) => chatSortIndex(a) - chatSortIndex(b));
  const toCreate = Math.max(0, targetCount - sortedExisting.length);
  const timestamp = nowIso();
  const created: Chat[] = [];
  const bySpecIndex: (Chat | undefined)[] = [];

  sortedExisting.forEach((chat, index) => {
    bySpecIndex[index] = chat;
  });

  for (let offset = 0; offset < toCreate; offset++) {
    const specIndex = sortedExisting.length + offset;
    const spec = CHAT_BRANCH_SPEC[specIndex];
    if (!spec) break;

    const parentChatId =
      spec.parentIndex === null ? null : (bySpecIndex[spec.parentIndex]?.id ?? null);
    const { x, y } = chatPositionFromThread(threadCanvasX, threadCanvasY, spec.col, spec.row);

    const chat: Chat = {
      id: crypto.randomUUID(),
      projectId,
      spaceId,
      threadId,
      createdBy,
      title: `Chat ${specIndex + 1}`,
      parentChatId,
      canvasX: x,
      canvasY: y,
      canvasWidth: CHAT_WINDOW_WIDTH,
      canvasHeight: CHAT_WINDOW_HEIGHT,
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    created.push(chat);
    bySpecIndex[specIndex] = chat;
  }

  return created;
}

export async function createChat(
  projectId: string,
  spaceId: string,
  threadId: string,
  createdBy: string,
  layoutIndex: number,
  parentChatId: string | null = null,
): Promise<Chat> {
  if (!threadId) {
    throw new ChatCreationError("Thread is required to create a chat.");
  }
  await delay(MOCK_DELAY_MS);

  const timestamp = nowIso();
  const { x, y } = canvasPositionForIndex(layoutIndex, 260, 220);

  return {
    id: crypto.randomUUID(),
    projectId,
    spaceId,
    threadId,
    createdBy,
    title: `Chat ${layoutIndex + 1}`,
    parentChatId,
    canvasX: x,
    canvasY: y,
    canvasWidth: CHAT_WINDOW_WIDTH,
    canvasHeight: CHAT_WINDOW_HEIGHT,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
