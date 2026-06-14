import { Fragment, useCallback, type ReactNode } from "react";

import { ThreadCanvasLabel } from "@/components/canvas/ThreadCanvasLabel";
import { useSpaceCanvas } from "@/contexts/SpaceCanvasContext";
import { useCanvasThreadDrag } from "@/hooks/use-canvas-thread-drag";
import { useCanvasZoom } from "@/contexts/CanvasZoomContext";
import {
  computeChatsBoundingLayout,
  getThreadGroupLabelLayout,
} from "@/lib/thread-group-layout";
import { cn } from "@/lib/utils";
import type { Chat, Thread } from "@/types/workspace";

type ThreadCanvasGroupProps = {
  thread: Thread;
  chats: Chat[];
  onThreadPositionsChange: (positions: { chatId: string; x: number; y: number }[]) => void;
  onThreadDelete?: (threadId: string) => void;
  onThreadRename?: (threadId: string, title: string) => void;
  children: ReactNode;
};

/** Hit target for thread padding; chats stay above and handle their own drag. */
export function ThreadCanvasGroup({
  thread,
  chats,
  onThreadPositionsChange,
  onThreadDelete,
  onThreadRename,
  children,
}: ThreadCanvasGroupProps) {
  const zoom = useCanvasZoom();
  const { setSelectedChatId } = useSpaceCanvas();
  const layout = computeChatsBoundingLayout(chats);
  const { onThreadSpacePointerDown } = useCanvasThreadDrag({
    chats,
    zoom,
    disabled: thread.locked,
    onPositionsChange: onThreadPositionsChange,
  });

  const handleThreadSpacePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      setSelectedChatId(null);
      onThreadSpacePointerDown(event);
    },
    [onThreadSpacePointerDown, setSelectedChatId],
  );

  if (!layout) {
    return <Fragment>{children}</Fragment>;
  }

  const labelLayout = getThreadGroupLabelLayout(layout);
  const hitTop = labelLayout.top;
  const hitHeight = layout.top + layout.height - hitTop;

  return (
    <>
      <ThreadCanvasLabel
        thread={thread}
        layout={layout}
        onRename={
          onThreadRename ? (title) => onThreadRename(thread.id, title) : undefined
        }
        onDelete={onThreadDelete ? () => onThreadDelete(thread.id) : undefined}
      />
      <div
        data-thread-space
        aria-label={`Move thread ${thread.title}`}
        className={cn(
          "absolute z-[6] touch-none",
          thread.locked ? "cursor-not-allowed" : "cursor-grab active:cursor-grabbing",
        )}
        style={{
          left: layout.left,
          top: hitTop,
          width: layout.width,
          height: hitHeight,
        }}
        onPointerDown={handleThreadSpacePointerDown}
      />
      {children}
    </>
  );
}
