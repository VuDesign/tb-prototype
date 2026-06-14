import type { ReactNode } from "react";

import type { ChatCardMessage } from "@/components/chat/ChatCard";
import { ChatMessageActions } from "@/components/chat/ChatMessageActions";
import { ChatMessageAvatar } from "@/components/chat/ChatMessageAvatar";
import type { ChatSelectionActionPayload } from "@/components/chat/ChatCardMessages";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { highlightColorClass, type MessageHighlight } from "@/lib/chat-highlights";
import { cn } from "@/lib/utils";

type ChatCardMessageProps = {
  chatId: string;
  message: ChatCardMessage;
  highlights?: MessageHighlight[];
  /** Tailwind max-width class for the bubble (canvas uses 75%). */
  maxWidthClassName?: string;
  onBranchFromMessage?: (payload: ChatSelectionActionPayload) => void;
  onPromoteToDocument?: (payload: ChatSelectionActionPayload) => void;
  onPromoteToComponent?: (payload: ChatSelectionActionPayload) => void;
  onTagMessage?: (payload: ChatSelectionActionPayload) => void;
};

function renderHighlightedContent(content: string, highlights: MessageHighlight[]): ReactNode {
  if (highlights.length === 0) return content;

  const sorted = [...highlights].sort((a, b) => a.start - b.start);
  const parts: ReactNode[] = [];
  let cursor = 0;

  for (const highlight of sorted) {
    const start = Math.max(0, Math.min(highlight.start, content.length));
    const end = Math.max(start, Math.min(highlight.end, content.length));
    if (start > cursor) {
      parts.push(content.slice(cursor, start));
    }
    if (end > start) {
      parts.push(
        <mark
          key={highlight.id}
          className={cn("rounded-sm px-0.5", highlightColorClass(highlight.color))}
        >
          {content.slice(start, end)}
        </mark>,
      );
    }
    cursor = Math.max(cursor, end);
  }

  if (cursor < content.length) {
    parts.push(content.slice(cursor));
  }

  return parts;
}

export function ChatCardMessageRow({
  chatId,
  message,
  highlights = [],
  maxWidthClassName = "max-w-[95%]",
  onBranchFromMessage,
  onPromoteToDocument,
  onPromoteToComponent,
  onTagMessage,
}: ChatCardMessageProps) {
  const { user } = useWorkspace();
  const isUser = message.role === "user";
  const messageHighlights = highlights.filter((h) => h.messageId === message.id);
  const authorName = user?.name ?? "You";

  return (
    <div
      className={cn(
        "flex w-full items-start gap-2",
        isUser ? "flex-row-reverse" : "flex-row",
      )}
    >
      <ChatMessageAvatar role={message.role} displayName={authorName} />
      <div
        className={cn(
          "flex min-w-0 flex-col gap-1",
          maxWidthClassName,
          isUser ? "items-end" : "items-start",
        )}
      >
        <p
          data-chat-message-id={message.id}
          className={cn(
            "w-full min-w-0 select-text whitespace-pre-wrap rounded-md px-2.5 py-1.5 text-xs leading-relaxed",
            isUser ? "bg-muted/40 text-foreground" : "text-foreground",
          )}
        >
          {renderHighlightedContent(message.content, messageHighlights)}
        </p>
        {!isUser ? (
          <ChatMessageActions
            chatId={chatId}
            messageId={message.id}
            content={message.content}
            onBranch={onBranchFromMessage}
            onPromoteToDocument={onPromoteToDocument}
            onPromoteToComponent={onPromoteToComponent}
            onTag={onTagMessage}
          />
        ) : null}
      </div>
    </div>
  );
}
