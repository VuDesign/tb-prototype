import { useCallback, useRef, useState } from "react";

import { useWorkspace } from "@/contexts/WorkspaceContext";
import type { SpaceDropPosition } from "@/lib/space-order";

const DRAG_THRESHOLD_PX = 4;

export type SpaceDropIndicator = {
  targetSpaceId: string;
  position: SpaceDropPosition;
};

function shouldIgnoreSpacePointerTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'button, input, textarea, [contenteditable="true"], [data-space-subnav], [data-sidebar="menu-sub"]',
    ),
  );
}

function getSpaceIdFromMenuItem(menuItem: Element): string | null {
  const dragItem = menuItem.querySelector("[data-space-drag-item]");
  return dragItem?.getAttribute("data-space-id") ?? null;
}

function resolveDropTarget(
  clientX: number,
  clientY: number,
  excludeSpaceId: string,
): SpaceDropIndicator | null {
  const elements = document.elementsFromPoint(clientX, clientY);

  for (const element of elements) {
    const menuItem = element.closest("[data-sidebar='menu-item']");
    if (!menuItem) continue;

    const spaceId = getSpaceIdFromMenuItem(menuItem);
    if (!spaceId || spaceId === excludeSpaceId) continue;

    const rect = menuItem.getBoundingClientRect();
    return {
      targetSpaceId: spaceId,
      position: clientY < rect.top + rect.height / 2 ? "before" : "after",
    };
  }

  return null;
}

export function useSpaceDragReorder(projectId: string) {
  const { reorderSpacesInProject } = useWorkspace();
  const suppressClickRef = useRef(false);
  const dropTargetRef = useRef<SpaceDropIndicator | null>(null);
  const [dropIndicator, setDropIndicator] = useState<SpaceDropIndicator | null>(null);
  const [isDraggingSpace, setIsDraggingSpace] = useState(false);
  const dragStateRef = useRef<{
    spaceId: string;
    pointerId: number;
    startX: number;
    startY: number;
    dragging: boolean;
  } | null>(null);

  const onSpacePointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>, spaceId: string) => {
      if (shouldIgnoreSpacePointerTarget(event.target)) return;
      if (event.button !== 0) return;

      const target = event.currentTarget;

      dropTargetRef.current = null;
      setDropIndicator(null);
      setIsDraggingSpace(false);
      dragStateRef.current = {
        spaceId,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        dragging: false,
      };

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const state = dragStateRef.current;
        if (!state || moveEvent.pointerId !== state.pointerId) return;

        const distance = Math.hypot(
          moveEvent.clientX - state.startX,
          moveEvent.clientY - state.startY,
        );
        if (distance < DRAG_THRESHOLD_PX) return;

        if (!state.dragging) {
          state.dragging = true;
          setIsDraggingSpace(true);
          moveEvent.preventDefault();
          try {
            target.setPointerCapture(moveEvent.pointerId);
          } catch {
            // Pointer capture may fail if the pointer was released.
          }
        }

        const nextTarget = resolveDropTarget(
          moveEvent.clientX,
          moveEvent.clientY,
          state.spaceId,
        );
        dropTargetRef.current = nextTarget;
        setDropIndicator(nextTarget);
      };

      const finish = (endEvent: PointerEvent) => {
        const state = dragStateRef.current;

        if (state?.dragging) {
          try {
            target.releasePointerCapture(endEvent.pointerId);
          } catch {
            // Capture may already be released.
          }
        }

        target.removeEventListener("pointermove", handlePointerMove);
        target.removeEventListener("pointerup", finish);
        target.removeEventListener("pointercancel", finish);

        const dropTarget =
          dropTargetRef.current ??
          (state?.dragging
            ? resolveDropTarget(endEvent.clientX, endEvent.clientY, state.spaceId)
            : null);

        if (state?.dragging && dropTarget) {
          reorderSpacesInProject(
            projectId,
            state.spaceId,
            dropTarget.targetSpaceId,
            dropTarget.position,
          );
        }

        if (state?.dragging) {
          suppressClickRef.current = true;
          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 0);
        }

        dragStateRef.current = null;
        dropTargetRef.current = null;
        setDropIndicator(null);
        setIsDraggingSpace(false);
      };

      target.addEventListener("pointermove", handlePointerMove);
      target.addEventListener("pointerup", finish);
      target.addEventListener("pointercancel", finish);
    },
    [projectId, reorderSpacesInProject],
  );

  const shouldSuppressSpaceClick = useCallback(() => suppressClickRef.current, []);

  return { onSpacePointerDown, shouldSuppressSpaceClick, dropIndicator, isDraggingSpace };
}
