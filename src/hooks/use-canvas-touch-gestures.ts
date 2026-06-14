import {
  useEffect,
  useRef,
  type Dispatch,
  type MutableRefObject,
  type RefObject,
  type SetStateAction,
} from "react";

import type { CanvasPan } from "@/hooks/use-canvas-pan";
import { clampCanvasZoom } from "@/lib/canvas-zoom";
import { viewportPointFromClient, zoomPanTowardPoint } from "@/lib/canvas-viewport";

type UseCanvasTouchGesturesOptions = {
  enabled: boolean;
  viewportRef: RefObject<HTMLElement | null>;
  zoomRef: MutableRefObject<number>;
  panRef: MutableRefObject<CanvasPan>;
  setPan: Dispatch<SetStateAction<CanvasPan>>;
  setZoom: Dispatch<SetStateAction<number>>;
};

function touchDistance(touches: TouchList): number {
  if (touches.length < 2) return 0;
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

function touchCentroidInViewport(viewport: HTMLElement, touches: TouchList): { x: number; y: number } {
  let clientX = 0;
  let clientY = 0;
  for (let i = 0; i < touches.length; i++) {
    clientX += touches[i].clientX;
    clientY += touches[i].clientY;
  }
  clientX /= touches.length;
  clientY /= touches.length;
  return viewportPointFromClient(viewport, clientX, clientY);
}

/** Pinch in zooms in; pinch out zooms out; two-finger drag pans the viewport. */
export function useCanvasTouchGestures({
  enabled,
  viewportRef,
  zoomRef,
  panRef,
  setPan,
  setZoom,
}: UseCanvasTouchGesturesOptions) {
  const gestureRef = useRef<{
    startDistance: number;
    startZoom: number;
    startPan: CanvasPan;
    lastCentroid: { x: number; y: number };
  } | null>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !enabled) return;

    const applyZoomAtPoint = (nextZoom: number, pointX: number, pointY: number) => {
      const clamped = clampCanvasZoom(nextZoom);
      if (clamped === zoomRef.current) return;

      const nextPan = zoomPanTowardPoint(panRef.current, zoomRef.current, clamped, pointX, pointY);
      panRef.current = nextPan;
      zoomRef.current = clamped;
      setPan(nextPan);
      setZoom(clamped);
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length < 2) {
        gestureRef.current = null;
        return;
      }

      const centroid = touchCentroidInViewport(viewport, event.touches);
      gestureRef.current = {
        startDistance: touchDistance(event.touches),
        startZoom: zoomRef.current,
        startPan: { ...panRef.current },
        lastCentroid: centroid,
      };
    };

    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length < 2) return;

      event.preventDefault();

      const start = gestureRef.current;
      if (!start || start.startDistance <= 0) return;

      const centroid = touchCentroidInViewport(viewport, event.touches);
      const distance = touchDistance(event.touches);

      const nextZoom = clampCanvasZoom(start.startZoom * (start.startDistance / distance));
      applyZoomAtPoint(nextZoom, centroid.x, centroid.y);

      const panDeltaX = centroid.x - start.lastCentroid.x;
      const panDeltaY = centroid.y - start.lastCentroid.y;
      if (panDeltaX !== 0 || panDeltaY !== 0) {
        const nextPan = {
          x: panRef.current.x + panDeltaX,
          y: panRef.current.y + panDeltaY,
        };
        panRef.current = nextPan;
        setPan(nextPan);
        start.lastCentroid = centroid;
      }
    };

    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length >= 2) return;
      gestureRef.current = null;
    };

    viewport.addEventListener("touchstart", onTouchStart, { passive: true });
    viewport.addEventListener("touchmove", onTouchMove, { passive: false });
    viewport.addEventListener("touchend", onTouchEnd);
    viewport.addEventListener("touchcancel", onTouchEnd);

    return () => {
      viewport.removeEventListener("touchstart", onTouchStart);
      viewport.removeEventListener("touchmove", onTouchMove);
      viewport.removeEventListener("touchend", onTouchEnd);
      viewport.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [enabled, panRef, setPan, setZoom, viewportRef, zoomRef]);
}
