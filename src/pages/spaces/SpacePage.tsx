import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Settings } from "lucide-react";

import { ExpandedChatFocus, type ChatSelectionActionPayload } from "@/components/chat";
import { CanvasImportScreen } from "@/components/canvas/CanvasImportScreen";
import { SpaceCanvasViewport } from "@/components/canvas/SpaceCanvasViewport";
import { Button } from "@/components/ui/button";
import type { CanvasViewportHandle } from "@/components/canvas/CanvasSurface";
import { SpaceCanvasLayer } from "@/components/canvas/SpaceCanvasLayer";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useSpaceCanvas } from "@/contexts/SpaceCanvasContext";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAppChrome } from "@/hooks/use-app-chrome";
import { getChatsForThreadSorted } from "@/lib/chat-branch-layout";
import { resolveChatPlacement, resolveChatPosition } from "@/lib/chat-collision";
import { threadHasBranchOutline } from "@/lib/thread-group-layout";
import {
  DEFAULT_CANVAS_TOOL,
  isPlacementTool,
  selectCanvasTool,
  type CanvasTool,
  type PlacementCanvasTool,
} from "@/lib/canvas-tools";
import {
  CANVAS_WORLD_ORIGIN_X,
  CANVAS_WORLD_ORIGIN_Y,
  computeCanvasWorldSize,
} from "@/lib/canvas-world";
import { clearWindowSelection } from "@/lib/chat-message-selection";
import { getCanvasRectForChat } from "@/lib/frame-chat-on-viewport";
import { DocumentSpaceView } from "@/components/documents/DocumentSpaceView";
import { spaceSettingsPath } from "@/lib/onboarding-routes";
import { resolveSpaceCanvasVariant } from "@/lib/space-canvas-variant";
import { getCanvasDisplayTitle } from "@/lib/workspace-labels";
import { resolveSpaceType } from "@/lib/space-types";
import type { Chat } from "@/types/workspace";

type SpaceLocationState = {
  canvasId?: string;
};

export default function SpacePage() {
  const { projectId, spaceId } = useParams<{ projectId: string; spaceId: string }>();
  const location = useLocation();
  const canvasFromNav = (location.state as SpaceLocationState | null)?.canvasId ?? null;
  const {
    chats,
    threads,
    getProject,
    getSpace,
    getCanvasesForSpace,
    getCanvas,
    getThreadsForCanvas,
    getThread,
    placeChatOnCanvas,
    createCanvas,
    branchChatFromSelection,
    discardDraftChat,
    discardDraftChatsForCanvas,
    discardDraftChatsForSpace,
    updateChatPosition,
    updateChatPositions,
    updateChatSize,
    deleteThread,
    updateThreadTitle,
  } = useWorkspace();

  const project = projectId ? getProject(projectId) : undefined;
  const space = spaceId ? getSpace(spaceId) : undefined;
  const isDocumentSpace = space ? resolveSpaceType(space.type) === "document" : false;
  const [isAddingChat, setIsAddingChat] = useState(false);
  const [activeTool, setActiveTool] = useState<CanvasTool>(DEFAULT_CANVAS_TOOL);
  const [importScreenOpen, setImportScreenOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const {
    activeCanvasId,
    activeThreadId,
    canvasOpenNonce,
    focusedChatId,
    selectedChatId,
    syncActiveSpace,
    setActiveCanvas,
    setFocusedChat,
    setSelectedChatId,
    requestComposerFocus,
  } = useSpaceCanvas();

  const canvases = spaceId ? getCanvasesForSpace(spaceId) : [];

  const getCanvasChats = useCallback(
    (canvasId: string) => {
      const threadIds = getThreadsForCanvas(canvasId).map((t) => t.id);
      return chats.filter((c) => threadIds.includes(c.threadId));
    },
    [chats, getThreadsForCanvas],
  );

  const canvasChats = useMemo(
    () => (activeCanvasId ? getCanvasChats(activeCanvasId) : []),
    [activeCanvasId, getCanvasChats],
  );

  const canvasVariant = resolveSpaceCanvasVariant({
    hasActiveCanvas: Boolean(activeCanvasId),
    canvasHasChats: canvasChats.length > 0,
    importScreenOpen,
  });

  const canvasViewportRef = useRef<CanvasViewportHandle>(null);
  const prevSelectedChatIdRef = useRef<string | null>(null);
  const prevFocusedChatIdRef = useRef<string | null>(null);
  const prevActiveCanvasIdRef = useRef<string | null>(null);

  const abandonDraftChat = useCallback(
    (chatId: string) => {
      // Keep draft alive while it is expanded so the user can finish composing.
      if (focusedChatId === chatId) return;
      discardDraftChat(chatId);
      if (selectedChatId === chatId) setSelectedChatId(null);
    },
    [discardDraftChat, focusedChatId, selectedChatId, setSelectedChatId],
  );

  useEffect(() => {
    if (!spaceId) return;
    syncActiveSpace(spaceId);
  }, [spaceId, syncActiveSpace]);

  useEffect(() => {
    if (!spaceId) return;
    return () => {
      discardDraftChatsForSpace(spaceId);
    };
  }, [spaceId, discardDraftChatsForSpace]);

  useEffect(() => {
    return () => {
      setFocusedChat(null);
      setSelectedChatId(null);
    };
  }, [setFocusedChat, setSelectedChatId]);

  useEffect(() => {
    if (!spaceId || isDocumentSpace) return;

    const navCanvasValid =
      Boolean(canvasFromNav) && canvases.some((canvas) => canvas.id === canvasFromNav);
    if (navCanvasValid && activeCanvasId !== canvasFromNav) {
      setActiveCanvas(spaceId, canvasFromNav, null);
      return;
    }

    if (canvases.length === 0) return;
    const canvasStillValid =
      activeCanvasId && canvases.some((canvas) => canvas.id === activeCanvasId);
    if (canvasStillValid) return;
    setActiveCanvas(spaceId, canvases[0].id, null);
  }, [
    activeCanvasId,
    canvasFromNav,
    canvases,
    isDocumentSpace,
    setActiveCanvas,
    spaceId,
  ]);

  useEffect(() => {
    if (!activeCanvasId) return;
    setImportScreenOpen(false);
    setActiveTool(DEFAULT_CANVAS_TOOL);
    setError(null);
  }, [activeCanvasId]);

  useEffect(() => {
    const previous = prevActiveCanvasIdRef.current;
    prevActiveCanvasIdRef.current = activeCanvasId;
    if (previous && previous !== activeCanvasId) {
      discardDraftChatsForCanvas(previous);
    }
  }, [activeCanvasId, discardDraftChatsForCanvas]);

  useEffect(() => {
    const previous = prevSelectedChatIdRef.current;
    prevSelectedChatIdRef.current = selectedChatId;
    if (previous && previous !== selectedChatId) {
      abandonDraftChat(previous);
    }
  }, [abandonDraftChat, selectedChatId]);

  useEffect(() => {
    const previous = prevFocusedChatIdRef.current;
    prevFocusedChatIdRef.current = focusedChatId;
    if (previous && previous !== focusedChatId) {
      abandonDraftChat(previous);
    }
  }, [abandonDraftChat, focusedChatId]);

  useEffect(() => {
    if (!selectedChatId) return;
    if (!chats.some((chat) => chat.id === selectedChatId)) {
      setSelectedChatId(null);
    }
  }, [chats, selectedChatId, setSelectedChatId]);

  const focusedChat = useMemo(
    () => (focusedChatId ? chats.find((c) => c.id === focusedChatId) : undefined),
    [chats, focusedChatId],
  );

  const selectedChatCanvasRect = useMemo(() => {
    if (!selectedChatId) return null;
    const chat = chats.find((c) => c.id === selectedChatId);
    return chat ? getCanvasRectForChat(chat) : null;
  }, [chats, selectedChatId]);

  useEffect(() => {
    if (!focusedChat || !spaceId) return;
    const thread = getThread(focusedChat.threadId);
    if (thread) {
      setActiveCanvas(spaceId, thread.canvasId, thread.id);
    }
  }, [focusedChat, getThread, setActiveCanvas, spaceId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (importScreenOpen) {
        setImportScreenOpen(false);
        return;
      }
      if (focusedChatId) {
        setFocusedChat(null);
        return;
      }
      setActiveTool(DEFAULT_CANVAS_TOOL);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [focusedChatId, importScreenOpen, setFocusedChat]);

  const activeCanvas = activeCanvasId ? getCanvas(activeCanvasId) : undefined;

  const headerSubtitle = useMemo(() => {
    if (activeCanvas) return getCanvasDisplayTitle(activeCanvas);
    return undefined;
  }, [activeCanvas]);

  const headerEnd = useMemo(
    () =>
      projectId && spaceId ? (
        <Button asChild variant="ghost" size="icon">
          <Link to={spaceSettingsPath(projectId, spaceId)} aria-label="Space settings">
            <Settings className="h-4 w-4" />
          </Link>
        </Button>
      ) : null,
    [projectId, spaceId],
  );

  useAppChrome({
    enabled: !isDocumentSpace,
    title: space?.name,
    subtitle: headerSubtitle,
    mainVariant: "canvas",
    headerEnd,
  });

  const worldSize = useMemo(
    () => computeCanvasWorldSize(canvasChats),
    [canvasChats],
  );

  const handleChatPositionChange = useCallback(
    (chatId: string, x: number, y: number) => {
      const chat = chats.find((c) => c.id === chatId);
      if (!chat) return;
      const threadChats = getChatsForThreadSorted(chats, chat.threadId);
      const thread = getThread(chat.threadId);
      const collisionSet = threadHasBranchOutline(threadChats)
        ? threadChats
        : thread
          ? getCanvasChats(thread.canvasId)
          : threadChats;
      const resolved = resolveChatPosition(chat, x, y, collisionSet);
      updateChatPosition(chatId, resolved.x, resolved.y);
    },
    [chats, getCanvasChats, getThread, updateChatPosition],
  );

  const handleThreadPositionsChange = useCallback(
    (positions: { chatId: string; x: number; y: number }[]) => {
      updateChatPositions(positions);
    },
    [updateChatPositions],
  );

  const handleThreadRename = useCallback(
    (threadId: string, title: string) => {
      updateThreadTitle(threadId, title);
    },
    [updateThreadTitle],
  );

  const handleThreadDelete = useCallback(
    (threadId: string) => {
      const removedChatIds = new Set(
        chats.filter((chat) => chat.threadId === threadId).map((chat) => chat.id),
      );
      deleteThread(threadId);
      if (focusedChatId && removedChatIds.has(focusedChatId)) {
        setFocusedChat(null);
      }
      if (activeThreadId === threadId && spaceId) {
        setActiveCanvas(spaceId, activeCanvasId, null);
      }
    },
    [
      activeCanvasId,
      activeThreadId,
      chats,
      deleteThread,
      focusedChatId,
      setActiveCanvas,
      setFocusedChat,
      spaceId,
    ],
  );

  const handleChatSizeChange = useCallback(
    (chatId: string, width: number, height: number) => {
      const chat = chats.find((c) => c.id === chatId);
      if (!chat) return;
      const threadChats = getChatsForThreadSorted(chats, chat.threadId);
      const thread = getThread(chat.threadId);
      const collisionSet = threadHasBranchOutline(threadChats)
        ? threadChats
        : thread
          ? getCanvasChats(thread.canvasId)
          : threadChats;
      const resolved = resolveChatPlacement(
        chat,
        chat.canvasX,
        chat.canvasY,
        width,
        height,
        collisionSet,
      );
      if (resolved.x !== chat.canvasX || resolved.y !== chat.canvasY) {
        updateChatPosition(chatId, resolved.x, resolved.y);
      }
      updateChatSize(chatId, resolved.width, resolved.height);
    },
    [chats, getCanvasChats, getThread, updateChatPosition, updateChatSize],
  );

  const centerChatOnCanvas = useCallback((chat: Chat) => {
    const rect = getCanvasRectForChat(chat);
    const center = () => canvasViewportRef.current?.centerOnCanvasRect(rect);
    center();
    requestAnimationFrame(() => {
      center();
      requestAnimationFrame(center);
    });
  }, []);

  const handleChatCenter = useCallback(
    (chatId: string) => {
      const chat = chats.find((c) => c.id === chatId);
      if (chat) centerChatOnCanvas(chat);
    },
    [centerChatOnCanvas, chats],
  );

  const frameAndFocusChat = useCallback(
    (chat: Chat) => {
      requestComposerFocus(chat.id);
      centerChatOnCanvas(chat);
    },
    [centerChatOnCanvas, requestComposerFocus],
  );

  const handleBranchFromSelection = useCallback(
    async (payload: ChatSelectionActionPayload) => {
      clearWindowSelection();
      try {
        const child = await branchChatFromSelection(payload);
        if (child && spaceId) {
          const thread = getThread(child.threadId);
          if (thread) {
            setActiveCanvas(spaceId, thread.canvasId, thread.id);
            setFocusedChat(null);
            setActiveTool(DEFAULT_CANVAS_TOOL);
            setSelectedChatId(child.id);
            frameAndFocusChat(child);
          }
        }
      } catch {
        setError("Could not branch chat from selection.");
      }
    },
    [
      branchChatFromSelection,
      frameAndFocusChat,
      getThread,
      setActiveCanvas,
      setFocusedChat,
      setSelectedChatId,
      spaceId,
    ],
  );

  const handlePromoteToDocument = useCallback((_payload: ChatSelectionActionPayload) => {
    // Placeholder until document entities exist on the canvas.
  }, []);

  const placeChatAtPoint = useCallback(
    async (point: { x: number; y: number }) => {
      if (!projectId || !spaceId || isAddingChat) return;

      setIsAddingChat(true);
      setError(null);
      try {
        let canvasId = activeCanvasId;
        let createdCanvas: Awaited<ReturnType<typeof createCanvas>> | undefined;
        if (!canvasId) {
          const existing = canvases[0];
          if (existing) {
            canvasId = existing.id;
          } else {
            createdCanvas = await createCanvas(projectId, spaceId);
            canvasId = createdCanvas.id;
          }
          setActiveCanvas(spaceId, canvasId, null);
        }

        const { thread, chat } = await placeChatOnCanvas(
          projectId,
          spaceId,
          point,
          canvasId,
          createdCanvas ? { canvas: createdCanvas } : undefined,
        );
        setActiveCanvas(spaceId, canvasId, thread.id);
        setActiveTool(DEFAULT_CANVAS_TOOL);
        frameAndFocusChat(chat);
      } catch {
        setError("Could not place a chat. Please try again.");
      } finally {
        setIsAddingChat(false);
      }
    },
    [
      projectId,
      spaceId,
      activeCanvasId,
      canvases,
      createCanvas,
      frameAndFocusChat,
      isAddingChat,
      placeChatOnCanvas,
      setActiveCanvas,
    ],
  );

  const handleStartChat = useCallback(async () => {
    if (!projectId || !spaceId || isAddingChat) return;

    setIsAddingChat(true);
    setError(null);
    try {
      const canvas = await createCanvas(projectId, spaceId);
      setActiveCanvas(spaceId, canvas.id, null);

      const { thread, chat } = await placeChatOnCanvas(
        projectId,
        spaceId,
        { x: CANVAS_WORLD_ORIGIN_X, y: CANVAS_WORLD_ORIGIN_Y },
        canvas.id,
        { canvas },
      );

      setActiveCanvas(spaceId, canvas.id, thread.id);
      setActiveTool(DEFAULT_CANVAS_TOOL);
      setSelectedChatId(chat.id);
      frameAndFocusChat(chat);
    } catch {
      setError("Could not place a chat. Please try again.");
    } finally {
      setIsAddingChat(false);
    }
  }, [
    projectId,
    spaceId,
    isAddingChat,
    createCanvas,
    placeChatOnCanvas,
    setActiveCanvas,
    setSelectedChatId,
    frameAndFocusChat,
  ]);

  const handleOpenUpload = useCallback(() => {
    setImportScreenOpen(true);
    setActiveTool(DEFAULT_CANVAS_TOOL);
  }, []);

  const handlePlaceDocument = useCallback(() => {
    setActiveTool(selectCanvasTool(activeTool, "document"));
  }, [activeTool]);

  const handleActiveToolChange = useCallback(
    (tool: CanvasTool) => {
      if (tool === "import") {
        setImportScreenOpen(true);
        setActiveTool(DEFAULT_CANVAS_TOOL);
        return;
      }
      setActiveTool(selectCanvasTool(activeTool, tool));
    },
    [activeTool],
  );

  const handleCanvasPlace = useCallback(
    async (point: { x: number; y: number }, tool: PlacementCanvasTool) => {
      if (!projectId || !spaceId || isAddingChat || !isPlacementTool(tool)) return;

      if (tool === "chat") {
        await placeChatAtPoint(point);
        return;
      }

      if (tool === "import") {
        setImportScreenOpen(true);
        setActiveTool(DEFAULT_CANVAS_TOOL);
        return;
      }

      if (tool === "document") {
        // Placeholder until document entities exist on the canvas.
      }
    },
    [isAddingChat, placeChatAtPoint, projectId, spaceId],
  );

  if (!project || !space || !projectId || !spaceId || space.projectId !== projectId) {
    return null;
  }

  if (isDocumentSpace) {
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <DocumentSpaceView projectId={projectId} spaceId={spaceId} space={space} />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {error && (
        <Alert variant="destructive" className="absolute left-4 right-4 top-4 z-10 shadow-sm">
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="relative min-h-0 flex-1">
        <SpaceCanvasViewport
          ref={canvasViewportRef}
          variant={canvasVariant}
          surfaceKey={`${activeCanvasId ?? "no-canvas"}-${canvasOpenNonce}`}
          zoomable={!focusedChatId}
          activeTool={activeTool}
          onCanvasPlace={handleCanvasPlace}
          worldWidth={worldSize.width}
          worldHeight={worldSize.height}
          className="min-h-0 h-full flex-1 rounded-none border-0"
          showToolbar={!focusedChatId && Boolean(activeCanvasId)}
          selectedCanvasRect={selectedChatCanvasRect}
          emptyState={{
            scope: activeCanvasId ? "canvas" : "space",
            onStartChat: handleStartChat,
            onPlaceDocument: handlePlaceDocument,
            onOpenUpload: handleOpenUpload,
            chatDisabled: isAddingChat,
            documentActive: activeTool === "document",
          }}
          toolbar={{
            activeTool,
            onActiveToolChange: handleActiveToolChange,
            chatDisabled: isAddingChat,
          }}
        >
          {activeCanvasId && canvasChats.length > 0 ? (
            <SpaceCanvasLayer
              canvasId={activeCanvasId}
              threads={threads}
              chats={chats}
              onChatPositionChange={handleChatPositionChange}
              onThreadPositionsChange={handleThreadPositionsChange}
              onThreadDelete={handleThreadDelete}
              onThreadRename={handleThreadRename}
              onChatSizeChange={handleChatSizeChange}
              onBranchFromSelection={handleBranchFromSelection}
              onPromoteToDocument={handlePromoteToDocument}
              onChatCenter={handleChatCenter}
            />
          ) : null}
        </SpaceCanvasViewport>

        {importScreenOpen ? (
          <CanvasImportScreen onClose={() => setImportScreenOpen(false)} />
        ) : null}

        {focusedChat ? (
          <ExpandedChatFocus
            chat={focusedChat}
            chats={chats}
            onClose={() => setFocusedChat(null)}
            onBranchFromSelection={handleBranchFromSelection}
            onPromoteToDocument={handlePromoteToDocument}
          />
        ) : null}
      </div>
    </div>
  );
}
