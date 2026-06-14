import { useCallback, useRef, useState, type RefObject } from "react";

import {
  clearDocumentSectionDropIndicators,
  DOC_SECTION_HANDLE_SELECTOR,
  DOC_SECTION_SELECTOR,
  getDocumentSectionDropTarget,
  moveDocumentSection,
  setDocumentSectionDropIndicator,
  type DocumentSectionDropPosition,
} from "@/lib/document-sections";

const DRAG_THRESHOLD_PX = 4;

export type DocumentSectionDropIndicator = {
  targetSection: HTMLElement;
  position: DocumentSectionDropPosition;
};

type UseDocumentSectionDragOptions = {
  editorRef: RefObject<HTMLDivElement | null>;
  onReorder: () => void;
};

export function useDocumentSectionDrag({
  editorRef,
  onReorder,
}: UseDocumentSectionDragOptions) {
  const suppressClickRef = useRef(false);
  const dropTargetRef = useRef<DocumentSectionDropIndicator | null>(null);
  const [isDraggingSection, setIsDraggingSection] = useState(false);
  const [dropIndicator, setDropIndicator] = useState<DocumentSectionDropIndicator | null>(
    null,
  );
  const dragStateRef = useRef<{
    section: HTMLElement;
    pointerId: number;
    startX: number;
    startY: number;
    dragging: boolean;
  } | null>(null);

  const onEditorPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const editor = editorRef.current;
      if (!editor) return;

      const handle = (event.target as Element).closest(DOC_SECTION_HANDLE_SELECTOR);
      if (!handle) return;
      if (event.button !== 0) return;

      const section = handle.closest<HTMLElement>(DOC_SECTION_SELECTOR);
      if (!section || !editor.contains(section)) return;

      event.preventDefault();
      event.stopPropagation();

      const target = event.currentTarget;
      target.setPointerCapture(event.pointerId);

      dropTargetRef.current = null;
      setDropIndicator(null);
      setIsDraggingSection(false);
      dragStateRef.current = {
        section,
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
          setIsDraggingSection(true);
          state.section.setAttribute("data-doc-section-dragging", "");
        }

        const nextTarget = getDocumentSectionDropTarget(
          editor,
          moveEvent.clientX,
          moveEvent.clientY,
          state.section,
        );
        dropTargetRef.current = nextTarget;
        setDropIndicator(nextTarget);
        if (nextTarget) {
          setDocumentSectionDropIndicator(
            editor,
            nextTarget.targetSection,
            nextTarget.position,
          );
        } else {
          clearDocumentSectionDropIndicators(editor);
        }
      };

      const finish = (endEvent: PointerEvent) => {
        const state = dragStateRef.current;

        try {
          target.releasePointerCapture(endEvent.pointerId);
        } catch {
          // Capture may already be released.
        }

        target.removeEventListener("pointermove", handlePointerMove);
        target.removeEventListener("pointerup", finish);
        target.removeEventListener("pointercancel", finish);

        const dropTarget =
          dropTargetRef.current ??
          (state?.dragging
            ? getDocumentSectionDropTarget(
                editor,
                endEvent.clientX,
                endEvent.clientY,
                state.section,
              )
            : null);

        if (state?.dragging) {
          state.section.removeAttribute("data-doc-section-dragging");
          clearDocumentSectionDropIndicators(editor);

          if (dropTarget) {
            moveDocumentSection(
              state.section,
              dropTarget.targetSection,
              dropTarget.position,
            );
            onReorder();
            suppressClickRef.current = true;
            window.setTimeout(() => {
              suppressClickRef.current = false;
            }, 0);
          }
        }

        dragStateRef.current = null;
        dropTargetRef.current = null;
        setDropIndicator(null);
        setIsDraggingSection(false);
      };

      target.addEventListener("pointermove", handlePointerMove);
      target.addEventListener("pointerup", finish);
      target.addEventListener("pointercancel", finish);
    },
    [editorRef, onReorder],
  );

  const shouldSuppressSectionClick = useCallback(() => suppressClickRef.current, []);

  return {
    onEditorPointerDown,
    shouldSuppressSectionClick,
    dropIndicator,
    isDraggingSection,
  };
}
