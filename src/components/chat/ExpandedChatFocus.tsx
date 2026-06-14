import { useMemo } from "react";

import { ChatCard } from "@/components/chat/ChatCard";
import { getChatsForThreadSorted } from "@/lib/chat-thread-utils";
import { buildChatCardMetadata } from "@/lib/chat-metadata";
import { getChatMessagesForDisplay } from "@/lib/chat-messages";
import { getChatDisplayTitle } from "@/lib/workspace-labels";
import { useSpaceCanvas } from "@/contexts/SpaceCanvasContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useChatComposer } from "@/hooks/use-chat-composer";
import type { Chat } from "@/types/workspace";

import type { ChatSelectionActionPayload } from "@/components/chat/ChatCardMessages";

type ExpandedChatFocusProps = {
  chat: Chat;
  chats: Chat[];
  onClose: () => void;
  onBranchFromSelection?: (payload: ChatSelectionActionPayload) => void;
  onPromoteToDocument?: (payload: ChatSelectionActionPayload) => void;
};

/** Full-viewport chat overlay on top of the space canvas. */
export function ExpandedChatFocus({
  chat,
  chats,
  onClose,
  onBranchFromSelection,
  onPromoteToDocument,
}: ExpandedChatFocusProps) {
  const { user, deleteChat, toggleChatFavorite, updateChatTitle } = useWorkspace();
  const { setFocusedChat } = useSpaceCanvas();
  const { sendMessage, stopReply, awaitingReply } = useChatComposer(chat.id);
  const threadChats = getChatsForThreadSorted(chats, chat.threadId);
  const chatIndex = Math.max(
    0,
    threadChats.findIndex((c) => c.id === chat.id),
  );

  const messages = useMemo(
    () => getChatMessagesForDisplay(chat, chatIndex),
    [chat, chatIndex],
  );

  const metadata = useMemo(
    () => buildChatCardMetadata(chat, messages, user),
    [chat, messages, user],
  );

  return (
    <div
      className="absolute inset-0 z-40 flex min-h-0 flex-col bg-background"
      role="dialog"
      aria-modal="true"
      aria-label={`Chat: ${getChatDisplayTitle(chat)}`}
    >
      <ChatCard
        chatId={chat.id}
        title={getChatDisplayTitle(chat)}
        metadata={metadata}
        messages={messages}
        size="fill"
        className="min-h-0 flex-1 shadow-none"
        onCollapseClick={onClose}
        isFavorite={chat.isFavorite}
        onRename={(title) => updateChatTitle(chat.id, title)}
        onToggleFavorite={() => toggleChatFavorite(chat.id)}
        onDelete={() => {
          deleteChat(chat.id);
          setFocusedChat(null);
          onClose();
        }}
        onBranchFromSelection={onBranchFromSelection}
        onPromoteToDocument={onPromoteToDocument}
        initialComposerDraft={chat.isDraft ? chat.draftComposerText : undefined}
        onSendMessage={sendMessage}
        onStopReply={stopReply}
        awaitingReply={awaitingReply}
      />
    </div>
  );
}
