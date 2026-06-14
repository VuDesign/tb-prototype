import { useLayoutEffect, useMemo } from "react";

import { ChatCard, type ChatSelectionActionPayload } from "@/components/chat";
import { useSpaceCanvas } from "@/contexts/SpaceCanvasContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useCanvasZoom } from "@/contexts/CanvasZoomContext";
import { getChatDimensions } from "@/lib/chat-canvas-constants";
import { buildChatCardMetadata } from "@/lib/chat-metadata";
import { getChatMessagesForDisplay } from "@/lib/chat-messages";
import { focusChatComposer } from "@/lib/focus-chat-composer";
import { getChatDisplayTitle } from "@/lib/workspace-labels";
import { useCanvasDrag } from "@/hooks/use-canvas-drag";
import { useCanvasResize } from "@/hooks/use-canvas-resize";
import { useChatComposer } from "@/hooks/use-chat-composer";
import type { Chat } from "@/types/workspace";

type DraggableCanvasChatProps = {
  chat: Chat;
  chatIndex: number;
  style?: React.CSSProperties;
  onPositionChange: (chatId: string, x: number, y: number) => void;
  onSizeChange: (chatId: string, width: number, height: number) => void;
  onBranchFromSelection?: (payload: ChatSelectionActionPayload) => void;
  onPromoteToDocument?: (payload: ChatSelectionActionPayload) => void;
  onCenterOnCanvas?: (chatId: string) => void;
};

/** Positions a {@link ChatCard} on the space canvas with drag and resize. */
export function DraggableCanvasChat({
  chat,
  chatIndex,
  style,
  onPositionChange,
  onSizeChange,
  onBranchFromSelection,
  onPromoteToDocument,
  onCenterOnCanvas,
}: DraggableCanvasChatProps) {
  const zoom = useCanvasZoom();
  const { user, deleteChat, toggleChatFavorite, updateChatTitle } = useWorkspace();
  const {
    setFocusedChat,
    focusedChatId,
    selectedChatId,
    setSelectedChatId,
    composerFocusChatId,
    clearComposerFocusRequest,
  } = useSpaceCanvas();
  const { sendMessage, stopReply, awaitingReply } = useChatComposer(chat.id);
  const { width, height } = getChatDimensions(chat);
  const isFocused = focusedChatId === chat.id;

  const messages = useMemo(
    () => getChatMessagesForDisplay(chat, chatIndex),
    [chat, chatIndex],
  );

  const metadata = useMemo(
    () => buildChatCardMetadata(chat, messages, user),
    [chat, messages, user],
  );

  useLayoutEffect(() => {
    if (composerFocusChatId !== chat.id) return;

    const tryFocus = () => focusChatComposer(chat.id);

    if (tryFocus()) {
      clearComposerFocusRequest();
      return;
    }

    const id = window.setTimeout(() => {
      if (tryFocus()) clearComposerFocusRequest();
    }, 0);
    const id2 = window.setTimeout(() => {
      if (tryFocus()) clearComposerFocusRequest();
    }, 50);

    return () => {
      window.clearTimeout(id);
      window.clearTimeout(id2);
    };
  }, [chat.id, clearComposerFocusRequest, composerFocusChatId]);

  const { onHeaderPointerDown } = useCanvasDrag({
    x: chat.canvasX,
    y: chat.canvasY,
    zoom,
    onPositionChange: (x, y) => onPositionChange(chat.id, x, y),
  });

  const { onResizePointerDown } = useCanvasResize({
    width,
    height,
    zoom,
    onSizeChange: (w, h) => onSizeChange(chat.id, w, h),
  });

  if (isFocused) {
    return null;
  }

  return (
    <ChatCard
      chatId={chat.id}
      title={getChatDisplayTitle(chat)}
      metadata={metadata}
      messages={messages}
      width={width}
      height={height}
      onCanvas
      className="absolute z-10 cursor-default shadow-md"
      style={{ left: chat.canvasX, top: chat.canvasY, ...style }}
      onHeaderPointerDown={onHeaderPointerDown}
      onHeaderDoubleClick={() => onCenterOnCanvas?.(chat.id)}
      onResizePointerDown={onResizePointerDown}
      onExpandClick={() => setFocusedChat(chat.id)}
      onBranchFromSelection={onBranchFromSelection}
      onPromoteToDocument={onPromoteToDocument}
      isFavorite={chat.isFavorite}
      onRename={(title) => updateChatTitle(chat.id, title)}
      onToggleFavorite={() => toggleChatFavorite(chat.id)}
      selected={selectedChatId === chat.id}
      onSelect={() => setSelectedChatId(chat.id)}
      onDelete={() => {
        deleteChat(chat.id);
        if (focusedChatId === chat.id) setFocusedChat(null);
        if (selectedChatId === chat.id) setSelectedChatId(null);
      }}
      initialComposerDraft={chat.isDraft ? chat.draftComposerText : undefined}
      onSendMessage={sendMessage}
      onStopReply={stopReply}
      awaitingReply={awaitingReply}
    />
  );
}
