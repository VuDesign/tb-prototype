import { forwardRef, type ReactNode } from "react";

import { CanvasFloatingToolbar } from "@/components/canvas/CanvasFloatingToolbar";
import {
  CanvasSurface,
  type CanvasViewportHandle,
} from "@/components/canvas/CanvasSurface";
import { SpaceCanvasEmptyState, type SpaceCanvasEmptyStateProps } from "@/components/canvas/SpaceCanvasEmptyState";
import {
  showsCanvasEmptyOverlay,
  showsCanvasFloatingToolbar,
  type SpaceCanvasVariant,
} from "@/lib/space-canvas-variant";
import type { CanvasTool, PlacementCanvasTool } from "@/lib/canvas-tools";
import type { CanvasRect } from "@/lib/canvas-viewport";

type SpaceCanvasViewportProps = {
  variant: SpaceCanvasVariant;
  surfaceKey?: string;
  zoomable?: boolean;
  activeTool?: CanvasTool;
  onCanvasPlace?: (point: { x: number; y: number }, tool: PlacementCanvasTool) => void;
  worldWidth?: number;
  worldHeight?: number;
  className?: string;
  /** Shown only for `canvas-empty` — center actions, no bottom toolbar. */
  emptyState: SpaceCanvasEmptyStateProps;
  /** Shown only for `canvas` — bottom floating toolbar. */
  toolbar: {
    activeTool: CanvasTool;
    onActiveToolChange: (tool: CanvasTool) => void;
    chatDisabled?: boolean;
  };
  showToolbar?: boolean;
  selectedCanvasRect?: CanvasRect | null;
  children?: ReactNode;
};

export const SpaceCanvasViewport = forwardRef<CanvasViewportHandle, SpaceCanvasViewportProps>(
  function SpaceCanvasViewport(
    {
      variant,
      surfaceKey,
      zoomable,
      activeTool,
      onCanvasPlace,
      worldWidth,
      worldHeight,
      className,
      emptyState,
      toolbar,
      showToolbar = true,
      selectedCanvasRect = null,
      children,
    },
    ref,
  ) {
    return (
      <CanvasSurface
        key={surfaceKey}
        ref={ref}
        data-space-canvas-variant={variant}
        zoomable={zoomable}
        activeTool={activeTool}
        onCanvasPlace={onCanvasPlace}
        worldWidth={worldWidth}
        worldHeight={worldHeight}
        className={className}
        minHeight="min-h-0"
        selectedCanvasRect={selectedCanvasRect}
        floatingToolbar={
          showToolbar && showsCanvasFloatingToolbar(variant) ? (
            <CanvasFloatingToolbar
              activeTool={toolbar.activeTool}
              onActiveToolChange={toolbar.onActiveToolChange}
              chatDisabled={toolbar.chatDisabled}
            />
          ) : undefined
        }
        viewportOverlay={
          showsCanvasEmptyOverlay(variant) ? <SpaceCanvasEmptyState {...emptyState} /> : undefined
        }
      >
        {children}
      </CanvasSurface>
    );
  },
);
