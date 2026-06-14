import {
  useCallback,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import { ChatCardComposer } from "@/components/chat/ChatCardComposer";
import {
  ChatCardDetailsOverlay,
  type ChatDetailsTab,
} from "@/components/chat/ChatCardDetailsOverlay";
import { ChatCardHeader } from "@/components/chat/ChatCardHeader";
import {
  ChatCardMessages,
  type ChatSelectionActionPayload,
} from "@/components/chat/ChatCardMessages";
import { useCanvasViewport } from "@/contexts/CanvasZoomContext";
import type { ChatCardMetadata } from "@/lib/chat-metadata";
import { getChatCardZoomCompensation } from "@/lib/canvas-zoom";
import { cn } from "@/lib/utils";

import type { ChatMessage } from "@/types/workspace";

export type ChatCardMessage = ChatMessage;

export type ChatCardProps = {
  /** Workspace chat id — required for branch/highlight actions. */
  chatId: string;
  title: string;
  metadata: ChatCardMetadata;
  messages: ChatCardMessage[];
  /** Fixed card size on canvas; `fill` uses the parent bounds (focused view). */
  size?: "fixed" | "fill";
  width?: number;
  height?: number;
  className?: string;
  style?: CSSProperties;
  /** When true, sets data-canvas-item for canvas hit-testing. */
  onCanvas?: boolean;
  placeholder?: string;
  sendLabel?: string;
  onSendMessage?: (text: string) => void | Promise<void>;
  onStopReply?: () => void;
  awaitingReply?: boolean;
  /** Drag the card from the header only (message body stays selectable). */
  onHeaderPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onHeaderDoubleClick?: (event: MouseEvent<HTMLElement>) => void;
  onResizePointerDown?: (event: PointerEvent<HTMLElement>) => void;
  /** Expand to focused view (canvas overview). */
  onExpandClick?: () => void;
  /** Collapse from focused view back to canvas overview. */
  onCollapseClick?: () => void;
  onBranchFromSelection?: (payload: ChatSelectionActionPayload) => void;
  onPromoteToDocument?: (payload: ChatSelectionActionPayload) => void;
  onRename?: (title: string) => void;
  onDelete?: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  selected?: boolean;
  onSelect?: () => void;
  /** Prefill composer when branching before the first send. */
  initialComposerDraft?: string;
  footer?: ReactNode;
};

function ChatCardChrome({
  children,
  chromeZoom = 1,
  chromeWidth,
  chromeHeight,
}: {
  children: ReactNode;
  chromeZoom?: number;
  chromeWidth?: number;
  chromeHeight?: number;
}) {
  const counterZoom = chromeZoom < 1 ? chromeZoom : undefined;

  return (
    <div className="relative h-full min-h-0 w-full min-w-0 overflow-hidden">
      <div
        className="flex min-h-0 flex-col text-xs"
        style={
          counterZoom && chromeWidth && chromeHeight
            ? {
                zoom: counterZoom,
                width: chromeWidth,
                height: chromeHeight,
                maxWidth: chromeWidth,
              }
            : { width: "100%", height: "100%" }
        }
      >
        {children}
      </div>
    </div>
  );
}

/** Skip card selection when the user interacts with controls inside the card. */
function shouldSelectChatCardFromPointer(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  return !target.closest(
    "button, a, input, textarea, select, [data-chat-composer], [data-composer-control], [data-canvas-chrome], [role='toolbar']",
  );
}

/**
 * Reusable chat card: header, scrollable messages, and composer.
 * Use on the canvas (with drag/resize handlers), in panels, or previews.
 */
export function ChatCard({
  chatId,
  title,
  metadata,
  messages,
  size = "fixed",
  width = 420,
  height = 680,
  className,
  style,
  onCanvas = false,
  placeholder = "Message…",
  sendLabel = "Send message",
  onSendMessage,
  onStopReply,
  awaitingReply = false,
  onHeaderPointerDown,
  onHeaderDoubleClick,
  onResizePointerDown,
  onExpandClick,
  onCollapseClick,
  onBranchFromSelection,
  onPromoteToDocument,
  onRename,
  onDelete,
  isFavorite,
  onToggleFavorite,
  selected,
  onSelect,
  initialComposerDraft,
  footer,
}: ChatCardProps) {
  const isFill = size === "fill";
  const { zoom: canvasZoom, viewportHeight } = useCanvasViewport();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsTab, setDetailsTab] = useState<ChatDetailsTab>("summary");

  const handleDetailsOpenChange = useCallback((open: boolean) => {
    if (open) setDetailsTab("summary");
    setDetailsOpen(open);
  }, []);

  const zoomCompensation =
    onCanvas && !isFill
      ? getChatCardZoomCompensation(canvasZoom, width, height, { viewportHeight })
      : null;

  const constrainContentWidth = onCanvas || isFill;

  const stopCanvasBubble = onCanvas
    ? {
        onClick: (e: MouseEvent) => e.stopPropagation(),
        onKeyDown: (e: KeyboardEvent) => e.stopPropagation(),
      }
    : {};

  const sizeStyle: CSSProperties = isFill
    ? { width: "100%", height: "100%" }
    : {
        width: zoomCompensation?.width ?? width,
        height: zoomCompensation?.height ?? height,
      };

  return (
    <div
      data-chat-card-id={chatId}
      {...(onCanvas ? { "data-canvas-item": true } : {})}
      {...(onCanvas && selected ? { "data-chat-card-selected": true } : {})}
      className={cn(
        "relative flex flex-col overflow-hidden border bg-card shadow-sm",
        isFill ? "h-full min-h-0 w-full shrink rounded-none" : "shrink-0 rounded-[12px]",
        onCanvas && selected && "ring-2 ring-ring ring-offset-2 ring-offset-background",
        className,
      )}
      style={{ ...sizeStyle, ...style }}
      {...stopCanvasBubble}
      onPointerDownCapture={
        onCanvas && onSelect
          ? (event) => {
              if (!shouldSelectChatCardFromPointer(event.target)) return;
              onSelect();
            }
          : undefined
      }
    >
      <ChatCardChrome
        chromeZoom={zoomCompensation?.chromeZoom}
        chromeWidth={zoomCompensation?.chromeWidth}
        chromeHeight={zoomCompensation?.chromeHeight}
      >
        <ChatCardHeader
          title={title}
          isFavorite={isFavorite}
          detailsOpen={detailsOpen}
          onDetailsOpenChange={handleDetailsOpenChange}
          onHeaderPointerDown={onHeaderPointerDown}
          onHeaderDoubleClick={onHeaderDoubleClick}
          onExpandClick={onExpandClick}
          onCollapseClick={onCollapseClick}
          onRename={onRename}
          onDelete={onDelete}
          onToggleFavorite={onToggleFavorite}
        />

        <div className="flex min-h-0 flex-1 flex-col">
          <ChatCardMessages
            chatId={chatId}
            messages={messages}
            constrainWidth={constrainContentWidth}
            messageMaxWidthClassName={onCanvas ? "max-w-[75%]" : "max-w-[95%]"}
            onBranchFromSelection={onBranchFromSelection}
            onPromoteToDocument={onPromoteToDocument}
          />
        </div>

        {footer ?? (
          <ChatCardComposer
            key={chatId}
            placeholder={placeholder}
            sendLabel={sendLabel}
            constrainWidth={constrainContentWidth}
            initialDraft={initialComposerDraft}
            onSend={onSendMessage}
            onStopReply={onStopReply}
            awaitingReply={awaitingReply}
            conversationLength={messages.length}
          />
        )}

        {detailsOpen ? (
          <ChatCardDetailsOverlay
            metadata={metadata}
            activeTab={detailsTab}
            onActiveTabChange={setDetailsTab}
            onClose={() => setDetailsOpen(false)}
          />
        ) : null}
      </ChatCardChrome>

      {onResizePointerDown ? (
        <div
          data-resize-handle
          role="presentation"
          aria-hidden
          className="absolute bottom-0 right-0 z-10 h-4 w-4 cursor-nwse-resize touch-none"
          onPointerDown={onResizePointerDown}
        >
          <svg
            viewBox="0 0 16 16"
            className="h-full w-full text-muted-foreground/50"
            fill="currentColor"
          >
            <path d="M14 14L8 14L14 8Z M14 14L14 10L10 14Z" />
          </svg>
        </div>
      ) : null}
    </div>
  );
}
