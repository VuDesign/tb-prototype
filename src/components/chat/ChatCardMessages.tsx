import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import type { ChatCardMessage } from "@/components/chat/ChatCard";
import { ChatCardMessageRow } from "@/components/chat/ChatCardMessage";
import { ChatMessageSelectionToolbar } from "@/components/chat/ChatMessageSelectionToolbar";
import { CHAT_MESSAGES_MAX_WIDTH } from "@/lib/chat-canvas-constants";
import { cn } from "@/lib/utils";
import { type ChatHighlightColor, type MessageHighlight } from "@/lib/chat-highlights";
import {
  clearWindowSelection,
  readMessageTextSelection,
  type MessageTextSelection,
} from "@/lib/chat-message-selection";

export type ChatSelectionActionPayload = {
  chatId: string;
  bubbleId: string;
  text: string;
  start: number;
  end: number;
};

type ChatCardMessagesProps = {
  chatId: string;
  messages: ChatCardMessage[];
  /** Cap and center the messages column (canvas cards when zoom widens the card). */
  constrainWidth?: boolean;
  messageMaxWidthClassName?: string;
  onBranchFromSelection?: (payload: ChatSelectionActionPayload) => void;
  onPromoteToDocument?: (payload: ChatSelectionActionPayload) => void;
  onPromoteToComponent?: (payload: ChatSelectionActionPayload) => void;
  onTagMessage?: (payload: ChatSelectionActionPayload) => void;
};

export function ChatCardMessages({
  chatId,
  messages,
  constrainWidth = false,
  messageMaxWidthClassName = "max-w-[95%]",
  onBranchFromSelection,
  onPromoteToDocument,
  onPromoteToComponent,
  onTagMessage,
}: ChatCardMessagesProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [highlights, setHighlights] = useState<MessageHighlight[]>([]);
  const [selection, setSelection] = useState<MessageTextSelection | null>(null);

  const clearSelection = useCallback(() => {
    setSelection(null);
    clearWindowSelection();
  }, []);

  const updateSelection = useCallback(() => {
    const root = scrollRef.current;
    if (!root) return;

    const active = document.activeElement;
    if (active && !root.contains(active) && active !== document.body) {
      return;
    }

    const next = readMessageTextSelection();
    if (!next) {
      setSelection(null);
      return;
    }
    if (!root.contains(document.getSelection()?.anchorNode ?? null)) {
      setSelection(null);
      return;
    }
    setSelection(next);
  }, []);

  useEffect(() => {
    const onSelectionChange = () => updateSelection();
    document.addEventListener("selectionchange", onSelectionChange);
    return () => document.removeEventListener("selectionchange", onSelectionChange);
  }, [updateSelection]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") clearSelection();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [clearSelection]);

  useEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    const onScroll = () => clearSelection();
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => root.removeEventListener("scroll", onScroll);
  }, [clearSelection]);

  useLayoutEffect(() => {
    const root = scrollRef.current;
    if (!root) return;
    root.scrollTop = root.scrollHeight;
  }, [messages.length]);

  const payloadFromSelection = (sel: MessageTextSelection): ChatSelectionActionPayload => ({
    chatId: sel.chatId,
    bubbleId: sel.bubbleId,
    text: sel.text,
    start: sel.start,
    end: sel.end,
  });

  const handleHighlight = (color: ChatHighlightColor) => {
    if (!selection) return;
    setHighlights((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        messageId: selection.bubbleId,
        start: selection.start,
        end: selection.end,
        color,
      },
    ]);
    clearSelection();
  };

  return (
    <>
      <div
        ref={scrollRef}
        data-chat-id={chatId}
        data-chat-messages-scroll
        className="min-h-0 flex-1 overflow-y-auto py-2"
        onMouseUp={updateSelection}
      >
        <div
          className={cn(
            "flex flex-col gap-4 px-2.5",
            constrainWidth && "mx-auto w-full",
          )}
          style={constrainWidth ? { maxWidth: CHAT_MESSAGES_MAX_WIDTH } : undefined}
        >
          {messages.map((message) => (
            <ChatCardMessageRow
              key={message.id}
              chatId={chatId}
              message={message}
              highlights={highlights}
              maxWidthClassName={messageMaxWidthClassName}
              onBranchFromMessage={onBranchFromSelection}
              onPromoteToDocument={onPromoteToDocument}
              onPromoteToComponent={onPromoteToComponent}
              onTagMessage={onTagMessage}
            />
          ))}
        </div>
      </div>

      {selection ? (
        <ChatMessageSelectionToolbar
          selection={selection}
          onHighlight={handleHighlight}
          onBranch={() => onBranchFromSelection?.(payloadFromSelection(selection))}
          onPromoteToDocument={() => onPromoteToDocument?.(payloadFromSelection(selection))}
          onClose={clearSelection}
        />
      ) : null}
    </>
  );
}
