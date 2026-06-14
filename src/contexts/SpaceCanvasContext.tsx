import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type SpaceCanvasContextValue = {
  activeSpaceId: string | null;
  activeCanvasId: string | null;
  activeThreadId: string | null;
  /** Bumped on every sidebar canvas open so the viewport can remount. */
  canvasOpenNonce: number;
  notifyCanvasOpen: () => void;
  /** Chat expanded to fill the canvas viewport (overview → focused chat). */
  focusedChatId: string | null;
  /** Canvas chat card selected for in-card scroll (click card to select, outside to clear). */
  selectedChatId: string | null;
  setSelectedChatId: (chatId: string | null) => void;
  syncActiveSpace: (spaceId: string) => void;
  setActiveCanvas: (
    spaceId: string | null,
    canvasId: string | null,
    threadId: string | null,
  ) => void;
  setFocusedChat: (chatId: string | null) => void;
  /** After placing a chat, focus its composer once the card is on screen. */
  composerFocusChatId: string | null;
  requestComposerFocus: (chatId: string) => void;
  clearComposerFocusRequest: () => void;
  /** Selected file in a document-type space. */
  activeDocumentId: string | null;
  setActiveDocument: (documentId: string | null) => void;
};

const SpaceCanvasContext = createContext<SpaceCanvasContextValue | null>(null);

export function SpaceCanvasProvider({ children }: { children: ReactNode }) {
  const [activeSpaceId, setActiveSpaceId] = useState<string | null>(null);
  const [activeCanvasId, setActiveCanvasId] = useState<string | null>(null);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [focusedChatId, setFocusedChatId] = useState<string | null>(null);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [composerFocusChatId, setComposerFocusChatId] = useState<string | null>(null);
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
  const [canvasOpenNonce, setCanvasOpenNonce] = useState(0);

  const notifyCanvasOpen = useCallback(() => {
    setCanvasOpenNonce((nonce) => nonce + 1);
  }, []);

  const syncActiveSpace = useCallback((spaceId: string) => {
    setActiveSpaceId(spaceId);
  }, []);

  const setActiveDocument = useCallback((documentId: string | null) => {
    setActiveDocumentId(documentId);
  }, []);

  const setActiveCanvas = useCallback(
    (spaceId: string | null, canvasId: string | null, threadId: string | null) => {
      setActiveSpaceId(spaceId);
      setActiveCanvasId(canvasId);
      setActiveThreadId(threadId);
    },
    [],
  );

  const setFocusedChat = useCallback((chatId: string | null) => {
    setFocusedChatId(chatId);
    if (chatId) setSelectedChatId(null);
  }, []);

  const requestComposerFocus = useCallback((chatId: string) => {
    setComposerFocusChatId(chatId);
  }, []);

  const clearComposerFocusRequest = useCallback(() => {
    setComposerFocusChatId(null);
  }, []);

  const value = useMemo(
    () => ({
      activeSpaceId,
      activeCanvasId,
      activeThreadId,
      canvasOpenNonce,
      notifyCanvasOpen,
      focusedChatId,
      selectedChatId,
      setSelectedChatId,
      syncActiveSpace,
      setActiveCanvas,
      setFocusedChat,
      composerFocusChatId,
      requestComposerFocus,
      clearComposerFocusRequest,
      activeDocumentId,
      setActiveDocument,
    }),
    [
      activeSpaceId,
      activeCanvasId,
      activeThreadId,
      canvasOpenNonce,
      notifyCanvasOpen,
      focusedChatId,
      selectedChatId,
      syncActiveSpace,
      setActiveCanvas,
      setFocusedChat,
      composerFocusChatId,
      requestComposerFocus,
      clearComposerFocusRequest,
      activeDocumentId,
      setActiveDocument,
    ],
  );

  return <SpaceCanvasContext.Provider value={value}>{children}</SpaceCanvasContext.Provider>;
}

export function useSpaceCanvas() {
  const ctx = useContext(SpaceCanvasContext);
  if (!ctx) {
    throw new Error("useSpaceCanvas must be used within SpaceCanvasProvider");
  }
  return ctx;
}
