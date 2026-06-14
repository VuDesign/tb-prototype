import type { ChatSelectionActionPayload } from "@/components/chat";
import { BranchedChatsOutline } from "@/components/canvas/BranchedChatsOutline";
import { ChatBranchConnections } from "@/components/canvas/ChatBranchConnections";
import { DraggableCanvasChat } from "@/components/canvas/DraggableCanvasChat";
import { ThreadCanvasGroup } from "@/components/canvas/ThreadCanvasGroup";
import { getChatsForThreadSorted, getThreadsForCanvasSorted } from "@/lib/chat-thread-utils";
import { threadHasBranchOutline } from "@/lib/thread-group-layout";
import type { Chat, Thread } from "@/types/workspace";

type SpaceCanvasLayerProps = {
  /** Active canvas page — only this canvas's threads and chats are rendered. */
  canvasId: string;
  threads: Thread[];
  chats: Chat[];
  onChatPositionChange: (chatId: string, x: number, y: number) => void;
  onThreadPositionsChange: (positions: { chatId: string; x: number; y: number }[]) => void;
  onThreadDelete: (threadId: string) => void;
  onThreadRename?: (threadId: string, title: string) => void;
  onChatSizeChange: (chatId: string, width: number, height: number) => void;
  onBranchFromSelection?: (payload: ChatSelectionActionPayload) => void;
  onPromoteToDocument?: (payload: ChatSelectionActionPayload) => void;
  onChatCenter?: (chatId: string) => void;
};

/** Renders chats for one canvas page — threads stay on the canvas, not in the sidebar. */
export function SpaceCanvasLayer({
  canvasId,
  threads,
  chats,
  onChatPositionChange,
  onThreadPositionsChange,
  onThreadDelete,
  onThreadRename,
  onChatSizeChange,
  onBranchFromSelection,
  onPromoteToDocument,
  onChatCenter,
}: SpaceCanvasLayerProps) {
  const canvasThreads = getThreadsForCanvasSorted(threads, canvasId);

  return (
    <>
      {canvasThreads.map((thread) => {
        const threadChats = getChatsForThreadSorted(chats, thread.id);
        if (threadChats.length === 0) return null;

        const branched = threadHasBranchOutline(threadChats);
        const hasBranchLinks = threadChats.some((chat) => chat.parentChatId);

        return (
          <ThreadCanvasGroup
            key={thread.id}
            thread={thread}
            chats={threadChats}
            onThreadPositionsChange={onThreadPositionsChange}
            onThreadDelete={onThreadDelete}
            onThreadRename={onThreadRename}
          >
            {hasBranchLinks ? (
              <ChatBranchConnections chats={threadChats} threadId={thread.id} />
            ) : null}
            {branched ? <BranchedChatsOutline chats={threadChats} /> : null}
            {threadChats.map((chat, index) => (
              <DraggableCanvasChat
                key={chat.id}
                chat={chat}
                chatIndex={index}
                onPositionChange={onChatPositionChange}
                onSizeChange={onChatSizeChange}
                onBranchFromSelection={onBranchFromSelection}
                onPromoteToDocument={onPromoteToDocument}
                onCenterOnCanvas={onChatCenter}
              />
            ))}
          </ThreadCanvasGroup>
        );
      })}
    </>
  );
}
