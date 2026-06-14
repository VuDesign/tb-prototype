import { Fragment } from "react";
import { ChevronUp, Layers } from "lucide-react";

import { BranchedChatsOutline } from "@/components/canvas/BranchedChatsOutline";
import { DraggableCanvasChat } from "@/components/canvas/DraggableCanvasChat";
import { Button } from "@/components/ui/button";
import { getChatsForThreadSorted } from "@/lib/chat-thread-utils";
import {
  computeChatsBoundingLayout,
  threadHasBranchOutline,
} from "@/lib/thread-group-layout";
import { getCanvasDisplayTitle, getThreadDisplayTitle } from "@/lib/workspace-labels";
import type { Chat, Canvas, Thread } from "@/types/workspace";

type ExpandedCanvasViewProps = {
  canvas: Canvas;
  threads: Thread[];
  expandedThreadId: string | null;
  chats: Chat[];
  onCollapseCanvas: () => void;
  onChatPositionChange: (chatId: string, x: number, y: number) => void;
  onChatSizeChange: (chatId: string, width: number, height: number) => void;
};

export function ExpandedCanvasView({
  canvas,
  threads,
  expandedThreadId,
  chats,
  onCollapseCanvas,
  onChatPositionChange,
  onChatSizeChange,
}: ExpandedCanvasViewProps) {
  const expandedThread = expandedThreadId
    ? threads.find((t) => t.id === expandedThreadId)
    : undefined;
  const visibleThread = expandedThread ?? threads[0];
  const visibleThreadChats = visibleThread
    ? getChatsForThreadSorted(chats, visibleThread.id)
    : [];
  const threadLayout = computeChatsBoundingLayout(visibleThreadChats);
  const chromeTop = threadLayout ? threadLayout.top - 52 : canvas.canvasY;
  const chromeLeft = threadLayout ? threadLayout.left : canvas.canvasX;

  return (
    <>
      <div
        data-canvas-chrome
        className="absolute z-30 flex max-w-md items-center justify-between gap-3 rounded-lg border bg-card/95 px-3 py-2 shadow-sm backdrop-blur-sm"
        style={{
          left: chromeLeft,
          top: chromeTop,
        }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Layers className="h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{getCanvasDisplayTitle(canvas)}</p>
            <p className="truncate text-xs text-muted-foreground">
              {expandedThread
                ? `Thread · ${getThreadDisplayTitle(expandedThread)}`
                : `Canvas · ${threads.length} thread${threads.length === 1 ? "" : "s"}`}
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          aria-label="Collapse canvas"
          onClick={(e) => {
            e.stopPropagation();
            onCollapseCanvas();
          }}
        >
          <ChevronUp className="h-4 w-4" />
        </Button>
      </div>

      {visibleThread && visibleThreadChats.length > 0 ? (
        <Fragment key={visibleThread.id}>
          {threadHasBranchOutline(visibleThreadChats) ? (
            <BranchedChatsOutline chats={visibleThreadChats} />
          ) : null}
          {visibleThreadChats.map((chat, index) => (
            <DraggableCanvasChat
              key={chat.id}
              chat={chat}
              chatIndex={index}
              onPositionChange={onChatPositionChange}
              onSizeChange={onChatSizeChange}
            />
          ))}
        </Fragment>
      ) : null}
    </>
  );
}
