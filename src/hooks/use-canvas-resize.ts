import { useCallback, useRef } from "react";

import { clampChatDimensions } from "@/lib/chat-canvas-constants";

type UseCanvasResizeOptions = {
  width: number;
  height: number;
  zoom?: number;
  onSizeChange: (width: number, height: number) => void;
};

export function useCanvasResize({ width, height, zoom = 1, onSizeChange }: UseCanvasResizeOptions) {
  const sizeRef = useRef({ width, height });
  sizeRef.current = { width, height };

  const onResizePointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      event.preventDefault();
      event.stopPropagation();

      const target = event.currentTarget;
      target.setPointerCapture(event.pointerId);

      const startX = event.clientX;
      const startY = event.clientY;
      const originW = sizeRef.current.width;
      const originH = sizeRef.current.height;

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const next = clampChatDimensions(
          originW + (moveEvent.clientX - startX) / zoom,
          originH + (moveEvent.clientY - startY) / zoom,
        );
        onSizeChange(next.width, next.height);
      };

      const handlePointerUp = (upEvent: PointerEvent) => {
        target.releasePointerCapture(upEvent.pointerId);
        target.removeEventListener("pointermove", handlePointerMove);
        target.removeEventListener("pointerup", handlePointerUp);
        target.removeEventListener("pointercancel", handlePointerUp);
      };

      target.addEventListener("pointermove", handlePointerMove);
      target.addEventListener("pointerup", handlePointerUp);
      target.addEventListener("pointercancel", handlePointerUp);
    },
    [onSizeChange, zoom],
  );

  return { onResizePointerDown };
}
