import { useCallback, useRef } from "react";

import type { Chat } from "@/types/workspace";

type ThreadChatPosition = { chatId: string; x: number; y: number };

type UseCanvasThreadDragOptions = {
  chats: Chat[];
  zoom?: number;
  disabled?: boolean;
  onPositionsChange: (positions: ThreadChatPosition[]) => void;
};

export function useCanvasThreadDrag({
  chats,
  zoom = 1,
  disabled = false,
  onPositionsChange,
}: UseCanvasThreadDragOptions) {
  const originsRef = useRef<Map<string, { x: number; y: number }>>(new Map());

  const onThreadSpacePointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (disabled || chats.length === 0) return;

      event.preventDefault();
      event.stopPropagation();

      const target = event.currentTarget;
      target.setPointerCapture(event.pointerId);

      originsRef.current = new Map(
        chats.map((chat) => [chat.id, { x: chat.canvasX, y: chat.canvasY }]),
      );

      const startX = event.clientX;
      const startY = event.clientY;

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const dx = (moveEvent.clientX - startX) / zoom;
        const dy = (moveEvent.clientY - startY) / zoom;
        onPositionsChange(
          chats.map((chat) => {
            const origin = originsRef.current.get(chat.id);
            return {
              chatId: chat.id,
              x: (origin?.x ?? chat.canvasX) + dx,
              y: (origin?.y ?? chat.canvasY) + dy,
            };
          }),
        );
      };

      const handlePointerUp = (upEvent: PointerEvent) => {
        target.releasePointerCapture(upEvent.pointerId);
        target.removeEventListener("pointermove", handlePointerMove);
        target.removeEventListener("pointerup", handlePointerUp);
        target.removeEventListener("pointercancel", handlePointerUp);
        originsRef.current.clear();
      };

      target.addEventListener("pointermove", handlePointerMove);
      target.addEventListener("pointerup", handlePointerUp);
      target.addEventListener("pointercancel", handlePointerUp);
    },
    [chats, disabled, onPositionsChange, zoom],
  );

  return { onThreadSpacePointerDown };
}
