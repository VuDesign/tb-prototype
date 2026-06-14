import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

import {
  applyImageBlockFit,
  getImageBlockFit,
  getImageBlockFromNode,
  getBlockDimensions,
  resizeImageBlockFromHandle,
  type DocumentImageFit,
  type ImageResizeHandle,
} from "@/lib/document-image-block";

type UseDocumentImageSelectionOptions = {
  editorRef: RefObject<HTMLDivElement | null>;
  scrollRootRef: RefObject<HTMLElement | null>;
  enabled: boolean;
  onImageChange: () => void;
};

type ResizeState = {
  block: HTMLElement;
  handle: ImageResizeHandle;
  startX: number;
  startY: number;
  origin: { width: number; height: number };
};

export function useDocumentImageSelection({
  editorRef,
  scrollRootRef,
  enabled,
  onImageChange,
}: UseDocumentImageSelectionOptions) {
  const [selectedBlock, setSelectedBlock] = useState<HTMLElement | null>(null);
  const [overlayRect, setOverlayRect] = useState<DOMRect | null>(null);
  const [fit, setFit] = useState<DocumentImageFit>("cover");
  const resizeStateRef = useRef<ResizeState | null>(null);
  const onImageChangeRef = useRef(onImageChange);
  onImageChangeRef.current = onImageChange;

  const updateOverlayRect = useCallback(() => {
    if (!selectedBlock) {
      setOverlayRect(null);
      return;
    }
    setOverlayRect(selectedBlock.getBoundingClientRect());
  }, [selectedBlock]);

  const selectBlock = useCallback((block: HTMLElement | null) => {
    setSelectedBlock(block);
    if (block) {
      setFit(getImageBlockFit(block));
      setOverlayRect(block.getBoundingClientRect());
    } else {
      setOverlayRect(null);
    }
  }, []);

  const handleFitChange = useCallback(
    (nextFit: DocumentImageFit) => {
      if (!selectedBlock) return;
      applyImageBlockFit(selectedBlock, nextFit);
      setFit(nextFit);
      updateOverlayRect();
      onImageChangeRef.current();
    },
    [selectedBlock, updateOverlayRect],
  );

  const handleResizePointerDown = useCallback(
    (handle: ImageResizeHandle, event: React.PointerEvent<HTMLButtonElement>) => {
      if (!selectedBlock) return;
      event.preventDefault();
      event.stopPropagation();

      const target = event.currentTarget;
      target.setPointerCapture(event.pointerId);

      resizeStateRef.current = {
        block: selectedBlock,
        handle,
        startX: event.clientX,
        startY: event.clientY,
        origin: getBlockDimensions(selectedBlock),
      };

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const state = resizeStateRef.current;
        if (!state || moveEvent.pointerId !== event.pointerId) return;

        resizeImageBlockFromHandle(
          state.block,
          state.handle,
          moveEvent.clientX - state.startX,
          moveEvent.clientY - state.startY,
          state.origin,
          moveEvent.shiftKey,
        );
        updateOverlayRect();
      };

      const finish = (endEvent: PointerEvent) => {
        const state = resizeStateRef.current;
        try {
          target.releasePointerCapture(endEvent.pointerId);
        } catch {
          // Already released.
        }

        target.removeEventListener("pointermove", handlePointerMove);
        target.removeEventListener("pointerup", finish);
        target.removeEventListener("pointercancel", finish);

        if (state) onImageChangeRef.current();
        resizeStateRef.current = null;
      };

      target.addEventListener("pointermove", handlePointerMove);
      target.addEventListener("pointerup", finish);
      target.addEventListener("pointercancel", finish);
    },
    [selectedBlock, updateOverlayRect],
  );

  useEffect(() => {
    if (!enabled) {
      selectBlock(null);
      return;
    }

    const editor = editorRef.current;
    if (!editor) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      const control = target instanceof Element ? target.closest("[data-doc-image-control]") : null;
      if (control) return;

      const block = getImageBlockFromNode(target instanceof Node ? target : null);
      if (block && editor.contains(block)) {
        event.preventDefault();
        selectBlock(block);
        return;
      }

      selectBlock(null);
    };

    editor.addEventListener("pointerdown", handlePointerDown, true);
    return () => editor.removeEventListener("pointerdown", handlePointerDown, true);
  }, [editorRef, enabled, selectBlock]);

  useEffect(() => {
    if (!selectedBlock) return;

    updateOverlayRect();
    const scrollRoot = scrollRootRef.current;
    const observer = new ResizeObserver(updateOverlayRect);
    observer.observe(selectedBlock);

    window.addEventListener("resize", updateOverlayRect);
    scrollRoot?.addEventListener("scroll", updateOverlayRect, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateOverlayRect);
      scrollRoot?.removeEventListener("scroll", updateOverlayRect);
    };
  }, [scrollRootRef, selectedBlock, updateOverlayRect]);

  useEffect(() => {
    if (!enabled) return;
    const editor = editorRef.current;
    if (!editor || !selectedBlock) return;
    if (!editor.contains(selectedBlock)) selectBlock(null);
  }, [editorRef, enabled, selectedBlock, selectBlock]);

  return {
    selectedBlock,
    overlayRect,
    fit,
    handleFitChange,
    handleResizePointerDown,
    clearSelection: () => selectBlock(null),
  };
}
