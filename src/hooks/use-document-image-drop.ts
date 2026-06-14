import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

import { insertDocumentImagesFromDrop } from "@/lib/document-images";

type UseDocumentImageDropOptions = {
  editorRef: RefObject<HTMLDivElement | null>;
  dropZoneRef: RefObject<HTMLElement | null>;
  onInserted: () => void;
  /** When false, listeners are not attached (e.g. folder view). */
  enabled: boolean;
  /** Changes when the document editor mounts so listeners re-bind to refs. */
  mountKey: string | null;
};

function isExternalFileDrag(dataTransfer: DataTransfer | null): boolean {
  if (!dataTransfer) return false;

  const types = Array.from(dataTransfer.types).map((type) => type.toLowerCase());
  if (types.includes("files")) return true;
  if (types.includes("application/x-moz-file")) return true;
  if (types.some((type) => type.startsWith("public."))) return true;
  if (types.includes("text/uri-list") || types.includes("text/html")) return true;
  // Safari may expose an empty types list while dragging files.
  if (types.length === 0) return true;

  return false;
}

function isWithinDropZone(event: Event, dropZone: HTMLElement): boolean {
  const target = event.target;
  if (!(target instanceof Node)) return false;
  return dropZone.contains(target);
}

export function useDocumentImageDrop({
  editorRef,
  dropZoneRef,
  onInserted,
  enabled,
  mountKey,
}: UseDocumentImageDropOptions) {
  const [imageDropActive, setImageDropActive] = useState(false);
  const depthRef = useRef(0);
  const onInsertedRef = useRef(onInserted);
  onInsertedRef.current = onInserted;

  const handleDragEnter = useCallback((event: React.DragEvent<HTMLElement>) => {
    if (!isExternalFileDrag(event.dataTransfer)) return;
    event.preventDefault();
    depthRef.current += 1;
    setImageDropActive(true);
  }, []);

  const handleDragOver = useCallback((event: React.DragEvent<HTMLElement>) => {
    if (!isExternalFileDrag(event.dataTransfer)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setImageDropActive(true);
  }, []);

  const handleDragLeave = useCallback((event: React.DragEvent<HTMLElement>) => {
    if (!isExternalFileDrag(event.dataTransfer)) return;
    depthRef.current = Math.max(0, depthRef.current - 1);
    if (depthRef.current === 0) setImageDropActive(false);
  }, []);

  useEffect(() => {
    if (!enabled || !mountKey) {
      setImageDropActive(false);
      return;
    }

    let cancelled = false;
    let removeListeners: (() => void) | null = null;

    const bindListeners = () => {
      if (cancelled) return;

      const editor = editorRef.current;
      const dropZone = dropZoneRef.current;
      if (!editor || !dropZone) {
        requestAnimationFrame(bindListeners);
        return;
      }

      const handleNativeDragEnter = (event: DragEvent) => {
        if (!isWithinDropZone(event, dropZone)) return;
        if (!isExternalFileDrag(event.dataTransfer)) return;
        event.preventDefault();
        setImageDropActive(true);
      };

      const handleNativeDragOver = (event: DragEvent) => {
        if (!isWithinDropZone(event, dropZone)) return;
        if (!isExternalFileDrag(event.dataTransfer)) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
        setImageDropActive(true);
      };

      const handleNativeDragLeave = (event: DragEvent) => {
        if (!isWithinDropZone(event, dropZone)) return;
        setImageDropActive(false);
      };

      const handleNativeDrop = async (event: DragEvent) => {
        if (!isWithinDropZone(event, dropZone)) return;
        if (!event.dataTransfer) return;

        event.preventDefault();
        event.stopPropagation();
        depthRef.current = 0;
        setImageDropActive(false);

        editor.focus();
        const inserted = await insertDocumentImagesFromDrop(editor, event.dataTransfer, {
          clientX: event.clientX,
          clientY: event.clientY,
        });

        if (inserted > 0) {
          editor.dispatchEvent(new Event("input", { bubbles: true }));
          onInsertedRef.current();
        }
      };

      const options: AddEventListenerOptions = { capture: true };
      const doc = dropZone.ownerDocument;

      doc.addEventListener("dragenter", handleNativeDragEnter, options);
      doc.addEventListener("dragover", handleNativeDragOver, options);
      doc.addEventListener("dragleave", handleNativeDragLeave, options);
      doc.addEventListener("drop", handleNativeDrop, options);

      removeListeners = () => {
        doc.removeEventListener("dragenter", handleNativeDragEnter, options);
        doc.removeEventListener("dragover", handleNativeDragOver, options);
        doc.removeEventListener("dragleave", handleNativeDragLeave, options);
        doc.removeEventListener("drop", handleNativeDrop, options);
      };
    };

    bindListeners();

    return () => {
      cancelled = true;
      removeListeners?.();
      setImageDropActive(false);
    };
  }, [dropZoneRef, editorRef, enabled, mountKey]);

  return {
    imageDropActive,
    dropZoneProps: {
      onDragEnter: handleDragEnter,
      onDragOver: handleDragOver,
      onDragLeave: handleDragLeave,
    },
  };
}
