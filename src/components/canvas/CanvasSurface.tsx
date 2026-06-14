import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Minus, Plus } from "lucide-react";

import { CanvasZoomProvider } from "@/contexts/CanvasZoomContext";
import { useSpaceCanvas } from "@/contexts/SpaceCanvasContext";
import { Button } from "@/components/ui/button";
import { useCanvasPan, type CanvasPan } from "@/hooks/use-canvas-pan";
import { useCanvasTouchGestures } from "@/hooks/use-canvas-touch-gestures";
import { CANVAS_ZOOM_STEP, clampCanvasZoom } from "@/lib/canvas-zoom";
import {
  CANVAS_WORLD_ORIGIN_X,
  CANVAS_WORLD_ORIGIN_Y,
  CANVAS_WORLD_MIN_HEIGHT,
  CANVAS_WORLD_MIN_WIDTH,
} from "@/lib/canvas-world";
import {
  DEFAULT_CANVAS_TOOL,
  getCanvasToolCursorStyle,
  isPlacementTool,
  type CanvasTool,
  type PlacementCanvasTool,
} from "@/lib/canvas-tools";
import type { SpaceCanvasVariant } from "@/lib/space-canvas-variant";
import {
  getInitialCanvasPan,
  getViewportToFrameCanvasRect,
  isCanvasBackgroundPointerTarget,
  panToCenterCanvasRect,
  type CanvasRect,
  shouldDelegateWheelToChatMessages,
  viewportPointFromClient,
  viewportPointToWorld,
  zoomFromWheelDelta,
  zoomPanTowardPoint,
} from "@/lib/canvas-viewport";
import { cn } from "@/lib/utils";

function blocksCanvasPlacement(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest("[data-canvas-item], [data-canvas-chrome], [data-thread-space]"));
}

function canPlaceOnCanvas(
  target: EventTarget | null,
  viewport: HTMLElement | null,
  button: number,
  spaceHeld: boolean,
  activeTool: CanvasTool,
): boolean {
  if (!isPlacementTool(activeTool) || !viewport || spaceHeld || button !== 0) return false;
  if (blocksCanvasPlacement(target)) return false;
  if (!(target instanceof Element)) return false;
  return viewport.contains(target);
}

type CanvasSurfaceProps = {
  children: ReactNode;
  /** {@link SpaceCanvasVariant} — `canvas-empty` hides bottom toolbar via parent. */
  "data-space-canvas-variant"?: SpaceCanvasVariant;
  className?: string;
  minHeight?: string;
  zoomable?: boolean;
  worldWidth?: number;
  worldHeight?: number;
  originX?: number;
  originY?: number;
  /** Centered floating toolbar (e.g. chat / document / import). */
  floatingToolbar?: ReactNode;
  /** Fixed overlay centered in the viewport (not affected by pan/zoom). */
  viewportOverlay?: ReactNode;
  /** Selected placement tool — shows matching cursor over the canvas. */
  activeTool?: CanvasTool;
  onCanvasPlace?: (point: { x: number; y: number }, tool: PlacementCanvasTool) => void;
  /** When set, zoom-in keeps this canvas rect centered in the viewport. */
  selectedCanvasRect?: CanvasRect | null;
};

export type CanvasViewportHandle = {
  centerOnCanvasRect: (rect: CanvasRect) => void;
};

export const CanvasSurface = forwardRef<CanvasViewportHandle, CanvasSurfaceProps>(
  function CanvasSurface(
    {
      children,
      "data-space-canvas-variant": canvasVariant,
      className,
      minHeight = "min-h-[480px]",
      zoomable = false,
      worldWidth = CANVAS_WORLD_MIN_WIDTH,
      worldHeight = CANVAS_WORLD_MIN_HEIGHT,
      originX = CANVAS_WORLD_ORIGIN_X,
      originY = CANVAS_WORLD_ORIGIN_Y,
      floatingToolbar,
      viewportOverlay,
      activeTool = DEFAULT_CANVAS_TOOL,
      onCanvasPlace,
      selectedCanvasRect = null,
    },
    ref,
  ) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<CanvasPan>({ x: 0, y: 0 });
  const [viewportHeight, setViewportHeight] = useState(0);
  const { setSelectedChatId } = useSpaceCanvas();
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  const viewportRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef({ x: 0, y: 0 });

  const { spaceHeld, isPanning, onPointerDown: onPanPointerDown } = useCanvasPan({
    enabled: zoomable,
    pan,
    setPan,
    viewportRef,
    placementToolActive: isPlacementTool(activeTool),
  });

  useCanvasTouchGestures({
    enabled: zoomable,
    viewportRef,
    zoomRef,
    panRef,
    setPan,
    setZoom,
  });

  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);

  useEffect(() => {
    panRef.current = pan;
  }, [pan]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const updateViewportHeight = () => {
      setViewportHeight(viewport.clientHeight);
    };

    updateViewportHeight();
    const observer = new ResizeObserver(updateViewportHeight);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  const didInitialPanRef = useRef(false);

  useEffect(() => {
    if (!zoomable || didInitialPanRef.current) return;
    const viewport = viewportRef.current;
    if (!viewport || viewport.clientWidth === 0) return;

    setPan(getInitialCanvasPan(viewport.clientWidth, viewport.clientHeight, originX, originY));
    cursorRef.current = {
      x: viewport.clientWidth / 2,
      y: viewport.clientHeight / 2,
    };
    didInitialPanRef.current = true;
  }, [zoomable, originX, originY, worldWidth, worldHeight]);

  const centerOnCanvasRect = useCallback(
    (rect: CanvasRect) => {
      const viewport = viewportRef.current;
      if (!viewport || !zoomable) return;

      const { pan: nextPan, zoom: nextZoom } = getViewportToFrameCanvasRect(
        viewport.clientWidth,
        viewport.clientHeight,
        originX,
        originY,
        rect,
      );

      panRef.current = nextPan;
      zoomRef.current = nextZoom;
      setPan(nextPan);
      setZoom(nextZoom);
      cursorRef.current = {
        x: viewport.clientWidth / 2,
        y: viewport.clientHeight / 2,
      };
    },
    [originX, originY, zoomable],
  );

  useImperativeHandle(ref, () => ({ centerOnCanvasRect }), [centerOnCanvasRect]);

  const applyZoomAtPoint = useCallback(
    (nextZoom: number, pointX: number, pointY: number) => {
      const clamped = clampCanvasZoom(nextZoom);
      if (clamped === zoomRef.current) return;

      const viewport = viewportRef.current;
      const zoomingIn = clamped > zoomRef.current;
      const nextPan =
        zoomingIn && selectedCanvasRect && viewport
          ? panToCenterCanvasRect(
              viewport.clientWidth,
              viewport.clientHeight,
              originX,
              originY,
              clamped,
              selectedCanvasRect,
            )
          : zoomPanTowardPoint(panRef.current, zoomRef.current, clamped, pointX, pointY);

      panRef.current = nextPan;
      zoomRef.current = clamped;
      setPan(nextPan);
      setZoom(clamped);
    },
    [originX, originY, selectedCanvasRect],
  );

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !zoomable) return;

    const onWheel = (event: WheelEvent) => {
      if (shouldDelegateWheelToChatMessages(event)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const point = viewportPointFromClient(viewport, event.clientX, event.clientY);
      cursorRef.current = point;

      // Pinch-to-zoom (trackpad) uses ctrlKey; mouse wheel zoom uses Ctrl (Win/Linux) or Command (macOS).
      if (event.ctrlKey || event.metaKey) {
        const nextZoom = zoomFromWheelDelta(zoomRef.current, event.deltaY);
        applyZoomAtPoint(nextZoom, point.x, point.y);
        return;
      }

      setPan((current) => {
        const next = {
          x: current.x - event.deltaX,
          y: current.y - event.deltaY,
        };
        panRef.current = next;
        return next;
      });
    };

    viewport.addEventListener("wheel", onWheel, { passive: false, capture: true });
    return () => viewport.removeEventListener("wheel", onWheel, { capture: true });
  }, [applyZoomAtPoint, zoomable]);

  const handleMouseMove = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    cursorRef.current = viewportPointFromClient(viewport, event.clientX, event.clientY);
  }, []);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const viewport = viewportRef.current;

      if (zoomable && event.button === 0 && isCanvasBackgroundPointerTarget(event.target)) {
        setSelectedChatId(null);
      }

      if (
        onCanvasPlace &&
        isPlacementTool(activeTool) &&
        canPlaceOnCanvas(event.target, viewport, event.button, spaceHeld, activeTool)
      ) {
        event.preventDefault();
        event.stopPropagation();
        const viewportPoint = viewportPointFromClient(viewport!, event.clientX, event.clientY);
        const world = viewportPointToWorld(viewportPoint, panRef.current, zoomRef.current, originX, originY);
        onCanvasPlace(world, activeTool);
        return;
      }

      onPanPointerDown(event);
    },
    [
      activeTool,
      onCanvasPlace,
      onPanPointerDown,
      originX,
      originY,
      setSelectedChatId,
      spaceHeld,
      zoomable,
    ],
  );

  const viewportCursorStyle =
    !isPanning && !spaceHeld && isPlacementTool(activeTool)
      ? getCanvasToolCursorStyle(activeTool)
      : undefined;

  const dotBackground = {
    backgroundImage: "radial-gradient(circle, oklch(0.75 0 0 / 0.35) 1px, transparent 1px)",
    backgroundSize: "20px 20px",
  };

  return (
    <div
      ref={viewportRef}
      data-canvas-surface
      data-space-canvas-variant={canvasVariant}
      className={cn(
        "relative touch-none overflow-hidden bg-muted/20",
        minHeight,
        zoomable &&
          !viewportCursorStyle &&
          (isPanning ? "cursor-grabbing" : spaceHeld ? "cursor-grab" : undefined),
        className,
      )}
      style={viewportCursorStyle ? { cursor: viewportCursorStyle } : undefined}
      onMouseMove={zoomable ? handleMouseMove : undefined}
      onPointerDown={zoomable ? handlePointerDown : undefined}
      onAuxClick={zoomable ? (e) => e.button === 1 && e.preventDefault() : undefined}
    >
      <div
        data-canvas-board
        className="absolute left-0 top-0"
        style={{
          width: worldWidth,
          height: worldHeight,
          transform: zoomable ? `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` : undefined,
          transformOrigin: "0 0",
          ...dotBackground,
        }}
      >
        <div
          className="relative"
          style={{
            position: "absolute",
            left: originX,
            top: originY,
          }}
        >
          <CanvasZoomProvider
            zoom={zoomable ? zoom : 1}
            viewportHeight={zoomable ? viewportHeight : 0}
          >
            {children}
          </CanvasZoomProvider>
        </div>
      </div>

      {viewportOverlay ? (
        <div
          data-canvas-chrome
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center p-8"
        >
          <div className="pointer-events-auto max-w-sm text-center">{viewportOverlay}</div>
        </div>
      ) : null}

      {floatingToolbar ? (
        <div
          data-canvas-chrome
          className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center"
        >
          <div className="pointer-events-auto">{floatingToolbar}</div>
        </div>
      ) : null}

      {zoomable && (
        <div
          data-canvas-chrome
          className="absolute bottom-3 right-3 z-30 flex items-center gap-0.5 rounded-md border bg-background/95 p-0.5 shadow-sm backdrop-blur-sm"
        >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              aria-label="Zoom out"
              onClick={() => {
                applyZoomAtPoint(
                  zoomRef.current - CANVAS_ZOOM_STEP,
                  cursorRef.current.x,
                  cursorRef.current.y,
                );
              }}
            >
              <Minus className="h-3.5 w-3.5" />
            </Button>
            <span className="min-w-[3rem] text-center text-xs tabular-nums text-muted-foreground">
              {Math.round(zoom * 100)}%
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              aria-label="Zoom in"
              onClick={() => {
                applyZoomAtPoint(
                  zoomRef.current + CANVAS_ZOOM_STEP,
                  cursorRef.current.x,
                  cursorRef.current.y,
                );
              }}
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
        </div>
      )}
    </div>
  );
});
