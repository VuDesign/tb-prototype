import { useCallback, useEffect, useRef, useState } from "react";

export type CanvasPan = {
  x: number;
  y: number;
};

function isTypingTarget(): boolean {
  const el = document.activeElement;
  if (!el) return false;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return true;
  return (el as HTMLElement).isContentEditable;
}

function blocksCanvasPan(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest("[data-canvas-item], [data-canvas-chrome], [data-thread-space]"));
}

function canStartPan(
  target: EventTarget | null,
  viewport: HTMLElement | null,
  button: number,
  spaceHeld: boolean,
  placementToolActive: boolean,
  pointerType: string,
): boolean {
  if (!viewport) return false;
  if (placementToolActive && button === 0 && !spaceHeld) return false;
  if (button === 1) return true;
  if (button === 0 && spaceHeld) return true;
  if (button === 0 && pointerType === "touch") return false;
  if (!(target instanceof Element)) return false;
  if (blocksCanvasPan(target)) return false;
  return viewport.contains(target);
}

type PanStart = {
  panX: number;
  panY: number;
  clientX: number;
  clientY: number;
};

type UseCanvasPanOptions = {
  enabled: boolean;
  pan: CanvasPan;
  setPan: React.Dispatch<React.SetStateAction<CanvasPan>>;
  viewportRef: React.RefObject<HTMLElement | null>;
  placementToolActive?: boolean;
};

export function useCanvasPan({
  enabled,
  pan,
  setPan,
  viewportRef,
  placementToolActive = false,
}: UseCanvasPanOptions) {
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const spaceHeldRef = useRef(false);
  const panRef = useRef(pan);
  const panStartRef = useRef<PanStart | null>(null);

  useEffect(() => {
    panRef.current = pan;
  }, [pan]);

  useEffect(() => {
    if (!enabled) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" || event.repeat || isTypingTarget()) return;
      spaceHeldRef.current = true;
      setSpaceHeld(true);
      event.preventDefault();
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space") return;
      spaceHeldRef.current = false;
      setSpaceHeld(false);
    };

    const onBlur = () => {
      spaceHeldRef.current = false;
      setSpaceHeld(false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [enabled]);

  const handleWindowPointerMove = useCallback(
    (event: PointerEvent) => {
      const start = panStartRef.current;
      if (!start) return;

      setPan({
        x: start.panX + (event.clientX - start.clientX),
        y: start.panY + (event.clientY - start.clientY),
      });
    },
    [setPan],
  );

  const handleWindowPointerUp = useCallback(() => {
    setIsPanning(false);
    panStartRef.current = null;
    window.removeEventListener("pointermove", handleWindowPointerMove);
    window.removeEventListener("pointerup", handleWindowPointerUp);
    window.removeEventListener("pointercancel", handleWindowPointerUp);
  }, [handleWindowPointerMove]);

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!enabled) return;

      const viewport = viewportRef.current;
      if (
        !canStartPan(
          event.target,
          viewport,
          event.button,
          spaceHeldRef.current,
          placementToolActive,
          event.pointerType,
        )
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      setIsPanning(true);
      panStartRef.current = {
        panX: panRef.current.x,
        panY: panRef.current.y,
        clientX: event.clientX,
        clientY: event.clientY,
      };

      window.addEventListener("pointermove", handleWindowPointerMove);
      window.addEventListener("pointerup", handleWindowPointerUp);
      window.addEventListener("pointercancel", handleWindowPointerUp);
    },
    [enabled, handleWindowPointerMove, handleWindowPointerUp, placementToolActive, viewportRef],
  );

  useEffect(
    () => () => {
      window.removeEventListener("pointermove", handleWindowPointerMove);
      window.removeEventListener("pointerup", handleWindowPointerUp);
      window.removeEventListener("pointercancel", handleWindowPointerUp);
    },
    [handleWindowPointerMove, handleWindowPointerUp],
  );

  return {
    spaceHeld,
    isPanning,
    onPointerDown,
  };
}
