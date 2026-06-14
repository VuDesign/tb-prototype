import { useCallback, useRef } from "react";

type UseCanvasDragOptions = {
  x: number;
  y: number;
  zoom?: number;
  onPositionChange: (x: number, y: number) => void;
};

export function useCanvasDrag({ x, y, zoom = 1, onPositionChange }: UseCanvasDragOptions) {
  const positionRef = useRef({ x, y });
  positionRef.current = { x, y };

  const onHeaderPointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      event.preventDefault();
      event.stopPropagation();

      const target = event.currentTarget;
      target.setPointerCapture(event.pointerId);

      const startX = event.clientX;
      const startY = event.clientY;
      const originX = positionRef.current.x;
      const originY = positionRef.current.y;

      const handlePointerMove = (moveEvent: PointerEvent) => {
        onPositionChange(
          originX + (moveEvent.clientX - startX) / zoom,
          originY + (moveEvent.clientY - startY) / zoom,
        );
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
    [onPositionChange, zoom],
  );

  return { onHeaderPointerDown };
}
