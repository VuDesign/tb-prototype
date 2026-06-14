import { useCallback, useRef, useState } from "react";

const DEFAULT_MAX_ENTRIES = 100;
const TYPING_DEBOUNCE_MS = 400;

type UseDocumentEditorHistoryOptions = {
  maxEntries?: number;
};

export function useDocumentEditorHistory({
  maxEntries = DEFAULT_MAX_ENTRIES,
}: UseDocumentEditorHistoryOptions = {}) {
  const pastRef = useRef<string[]>([]);
  const futureRef = useRef<string[]>([]);
  const currentRef = useRef("");
  const pendingContentRef = useRef<string | null>(null);
  const isApplyingHistoryRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);

  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const syncAvailability = useCallback(() => {
    setCanUndo(pastRef.current.length > 0);
    setCanRedo(futureRef.current.length > 0);
  }, []);

  const reset = useCallback(
    (content: string) => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      pendingContentRef.current = null;
      pastRef.current = [];
      futureRef.current = [];
      currentRef.current = content;
      syncAvailability();
    },
    [syncAvailability],
  );

  const commitSnapshot = useCallback(
    (nextContent: string) => {
      if (isApplyingHistoryRef.current) {
        currentRef.current = nextContent;
        return;
      }

      if (nextContent === currentRef.current) return;

      pastRef.current = [...pastRef.current.slice(-(maxEntries - 1)), currentRef.current];
      futureRef.current = [];
      currentRef.current = nextContent;
      syncAvailability();
    },
    [maxEntries, syncAvailability],
  );

  const flushPendingCommit = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    if (
      pendingContentRef.current !== null &&
      pendingContentRef.current !== currentRef.current
    ) {
      commitSnapshot(pendingContentRef.current);
    }
    pendingContentRef.current = null;
  }, [commitSnapshot]);

  const recordChange = useCallback(
    (nextContent: string) => {
      if (isApplyingHistoryRef.current) {
        currentRef.current = nextContent;
        return;
      }

      if (nextContent === currentRef.current) {
        pendingContentRef.current = null;
        return;
      }

      pendingContentRef.current = nextContent;

      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        if (pendingContentRef.current !== null) {
          commitSnapshot(pendingContentRef.current);
          pendingContentRef.current = null;
        }
      }, TYPING_DEBOUNCE_MS);
    },
    [commitSnapshot],
  );

  const recordImmediate = useCallback(
    (nextContent: string) => {
      flushPendingCommit();
      commitSnapshot(nextContent);
    },
    [commitSnapshot, flushPendingCommit],
  );

  const undo = useCallback((): string | null => {
    flushPendingCommit();
    if (pastRef.current.length === 0) return null;

    const previous = pastRef.current[pastRef.current.length - 1];
    pastRef.current = pastRef.current.slice(0, -1);
    futureRef.current = [currentRef.current, ...futureRef.current];

    isApplyingHistoryRef.current = true;
    currentRef.current = previous;
    syncAvailability();
    queueMicrotask(() => {
      isApplyingHistoryRef.current = false;
    });

    return previous;
  }, [flushPendingCommit, syncAvailability]);

  const redo = useCallback((): string | null => {
    flushPendingCommit();
    if (futureRef.current.length === 0) return null;

    const next = futureRef.current[0];
    futureRef.current = futureRef.current.slice(1);
    pastRef.current = [...pastRef.current.slice(-(maxEntries - 1)), currentRef.current];

    isApplyingHistoryRef.current = true;
    currentRef.current = next;
    syncAvailability();
    queueMicrotask(() => {
      isApplyingHistoryRef.current = false;
    });

    return next;
  }, [flushPendingCommit, maxEntries, syncAvailability]);

  return {
    canUndo,
    canRedo,
    reset,
    recordChange,
    recordImmediate,
    undo,
    redo,
    flushPendingCommit,
  };
}
