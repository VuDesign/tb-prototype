import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

import type { ChatSelectionActionPayload } from "@/components/chat/ChatCardMessages";
import { CHAT_WINDOW_HEIGHT, CHAT_WINDOW_WIDTH } from "@/lib/chat-canvas-constants";
import { placeBranchedChildBesideParent } from "@/lib/branch-chat-layout";
import { resolvePlacementCanvasId } from "@/lib/canvas-world";
import { enforceThreadChatSpacing, resolveChatPosition } from "@/lib/chat-collision";
import {
  appendMessage,
  createChatMessage,
  getMessagesForPersistence,
  MOCK_REPLY_DELAY_MS,
  pickMockAssistantReply,
  seedMessagesForNewChat,
} from "@/lib/chat-messages";
import { cancelPendingReply, waitForReplyOrCancel } from "@/lib/chat-pending-reply";
import { loadWorkspaceState, saveWorkspaceState } from "@/lib/session-storage";
import { reorderSpacesForProject, type SpaceDropPosition } from "@/lib/space-order";
import { createChat as createChatService } from "@/services/chat-service";
import { createCanvas as createCanvasService } from "@/services/canvas-service";
import { createProjectWithContext, type CreateProjectResult } from "@/services/project-service";
import {
  createDocumentFile,
  createDocumentFolder,
  uniqueDocumentName,
  uniqueFolderName,
} from "@/services/document-service";
import {
  renameDocumentNode as renameDocumentNodeRecord,
  updateDocumentMetadataRecord,
  type DocumentMetadataPatch,
} from "@/services/document-service";
import { createSpaceForProject, updateSpaceRecord } from "@/services/space-service";
import { collectDescendantIds } from "@/lib/document-tree";
import {
  DEFAULT_CHAT_TITLE,
  DEFAULT_CANVAS_TITLE,
  DEFAULT_THREAD_TITLE,
} from "@/lib/workspace-labels";
import { createThread as createThreadService } from "@/services/thread-service";
import type {
  Chat,
  Canvas,
  ContextItemSource,
  CreateProjectInput,
  CreateSpaceInput,
  UpdateSpaceInput,
  DocumentNode,
  OnboardingPhase,
  Project,
  Space,
  Thread,
  WorkspaceState,
  WorkspaceUser,
} from "@/types/workspace";

export type CreateProjectOptions = {
  contextSource?: ContextItemSource;
  completeOnboarding?: boolean;
};

type WorkspaceContextValue = WorkspaceState & {
  ensureUser: () => WorkspaceUser;
  setOnboardingPhase: (phase: OnboardingPhase) => void;
  createProject: (input: CreateProjectInput, options?: CreateProjectOptions) => Promise<CreateProjectResult>;
  createSpace: (projectId: string, input: CreateSpaceInput) => Promise<Space>;
  updateSpace: (spaceId: string, input: UpdateSpaceInput) => Promise<Space>;
  reorderSpacesInProject: (
    projectId: string,
    draggedSpaceId: string,
    targetSpaceId: string,
    position: SpaceDropPosition,
  ) => void;
  deleteSpace: (spaceId: string) => void;
  createCanvas: (
    projectId: string,
    spaceId: string,
    options?: { title?: string },
  ) => Promise<Canvas>;
  createThread: (canvasId: string) => Promise<Thread>;
  createChat: (projectId: string, spaceId: string, threadId: string) => Promise<Chat>;
  /** Chat tool: new thread + one chat at the click point (creates canvas if needed). */
  placeChatOnCanvas: (
    projectId: string,
    spaceId: string,
    point: { x: number; y: number },
    preferredCanvasId: string | null,
    options?: { canvas?: Canvas },
  ) => Promise<{ canvas: Canvas; thread: Thread; chat: Chat }>;
  updateChatPosition: (chatId: string, canvasX: number, canvasY: number) => void;
  /** Move multiple chats at once — preserves relative layout (e.g. thread drag). */
  updateChatPositions: (positions: { chatId: string; x: number; y: number }[]) => void;
  updateChatSize: (chatId: string, canvasWidth: number, canvasHeight: number) => void;
  toggleThreadLock: (threadId: string) => void;
  deleteThread: (threadId: string) => void;
  deleteCanvas: (canvasId: string) => void;
  deleteChat: (chatId: string) => void;
  updateCanvasTitle: (canvasId: string, title: string) => void;
  updateThreadTitle: (threadId: string, title: string) => void;
  updateChatTitle: (chatId: string, title: string) => void;
  toggleChatFavorite: (chatId: string) => void;
  branchChatFromSelection: (payload: ChatSelectionActionPayload) => Promise<Chat | null>;
  /** Remove an unsent branch draft if the user abandons it. */
  discardDraftChat: (chatId: string) => void;
  discardDraftChatsForCanvas: (canvasId: string) => void;
  discardDraftChatsForSpace: (spaceId: string) => void;
  sendChatMessage: (chatId: string, content: string) => Promise<void>;
  cancelChatReply: (chatId: string) => void;
  getProject: (projectId: string) => Project | undefined;
  getCanvas: (canvasId: string) => Canvas | undefined;
  getThread: (threadId: string) => Thread | undefined;
  getChat: (chatId: string) => Chat | undefined;
  getCanvasesForProject: (projectId: string) => Canvas[];
  getCanvasesForSpace: (spaceId: string) => Canvas[];
  getThreadsForCanvas: (canvasId: string) => Thread[];
  getThreadsForSpace: (spaceId: string) => Thread[];
  getChatsForThread: (threadId: string) => Chat[];
  getSpacesForProject: (projectId: string) => Space[];
  getSpace: (spaceId: string) => Space | undefined;
  getDocumentsForSpace: (spaceId: string) => DocumentNode[];
  getDocument: (documentId: string) => DocumentNode | undefined;
  createDocumentFolder: (
    projectId: string,
    spaceId: string,
    parentId: string | null,
    name?: string,
  ) => DocumentNode;
  createDocumentFile: (
    projectId: string,
    spaceId: string,
    parentId: string | null,
    name?: string,
  ) => DocumentNode;
  updateDocumentContent: (documentId: string, content: string) => void;
  updateDocumentMetadata: (documentId: string, patch: DocumentMetadataPatch) => void;
  renameDocumentNode: (documentId: string, name: string) => void;
  deleteDocumentNode: (documentId: string) => void;
  setActiveProjectId: (projectId: string | null) => void;
  userOwnsProject: (projectId: string) => boolean;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const PROTOTYPE_USER: WorkspaceUser = {
  id: "prototype-user",
  email: "you@treadbase.local",
  name: "Prototype User",
};

function persistState(state: WorkspaceState) {
  try {
    saveWorkspaceState(state);
  } catch (error) {
    console.error("Failed to persist workspace state", error);
  }
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<WorkspaceState>(() => loadWorkspaceState());

  const updateState = useCallback((updater: (prev: WorkspaceState) => WorkspaceState) => {
    setState((prev) => {
      const next = updater(prev);
      persistState(next);
      return next;
    });
  }, []);

  const ensureUser = useCallback((): WorkspaceUser => {
    if (state.user) return state.user;
    const user = PROTOTYPE_USER;
    updateState((prev) => ({ ...prev, user }));
    return user;
  }, [state.user, updateState]);

  const setOnboardingPhase = useCallback(
    (phase: OnboardingPhase) => {
      updateState((prev) => ({
        ...prev,
        onboardingPhase: prev.onboardingCompleted ? "complete" : phase,
      }));
    },
    [updateState],
  );

  const createProject = useCallback(
    async (input: CreateProjectInput, options?: CreateProjectOptions) => {
      const user = ensureUser();
      const contextSource = options?.contextSource ?? "user";
      const completeOnboarding = options?.completeOnboarding ?? false;
      const result = await createProjectWithContext(input, user.id, contextSource);

      updateState((prev) => ({
        ...prev,
        user,
        projects: [...prev.projects, result.project],
        spaces: [...prev.spaces, ...result.spaces],
        contextItems: result.contextItem
          ? [...prev.contextItems, result.contextItem]
          : prev.contextItems,
        onboardingCompleted: completeOnboarding ? true : prev.onboardingCompleted,
        onboardingPhase: completeOnboarding ? "complete" : prev.onboardingPhase,
        activeProjectId: result.project.id,
      }));

      return result;
    },
    [ensureUser, updateState],
  );

  const createSpace = useCallback(
    async (projectId: string, input: CreateSpaceInput) => {
      const space = createSpaceForProject(projectId, input);

      updateState((prev) => ({
        ...prev,
        spaces: [...prev.spaces, space],
      }));

      return space;
    },
    [updateState],
  );

  const updateSpace = useCallback(
    async (spaceId: string, input: UpdateSpaceInput) => {
      let updated: Space | undefined;
      updateState((prev) => {
        const existing = prev.spaces.find((s) => s.id === spaceId);
        if (!existing) return prev;
        updated = updateSpaceRecord(existing, input);
        return {
          ...prev,
          spaces: prev.spaces.map((s) => (s.id === spaceId ? updated! : s)),
        };
      });
      if (!updated) {
        throw new Error("Space not found");
      }
      return updated;
    },
    [updateState],
  );

  const reorderSpacesInProject = useCallback(
    (
      projectId: string,
      draggedSpaceId: string,
      targetSpaceId: string,
      position: SpaceDropPosition,
    ) => {
      updateState((prev) => ({
        ...prev,
        spaces: reorderSpacesForProject(
          prev.spaces,
          projectId,
          draggedSpaceId,
          targetSpaceId,
          position,
        ),
      }));
    },
    [updateState],
  );

  const deleteSpace = useCallback(
    (spaceId: string) => {
      const space = state.spaces.find((s) => s.id === spaceId);
      if (!space || space.isDefault) {
        throw new Error("Cannot delete this space.");
      }

      const threadIds = new Set(
        state.threads.filter((thread) => thread.spaceId === spaceId).map((thread) => thread.id),
      );
      state.chats
        .filter((chat) => chat.spaceId === spaceId || threadIds.has(chat.threadId))
        .forEach((chat) => cancelPendingReply(chat.id));

      updateState((prev) => ({
        ...prev,
        spaces: prev.spaces.filter((s) => s.id !== spaceId),
        canvases: prev.canvases.filter((canvas) => canvas.spaceId !== spaceId),
        threads: prev.threads.filter((thread) => thread.spaceId !== spaceId),
        chats: prev.chats.filter(
          (chat) => chat.spaceId !== spaceId && !threadIds.has(chat.threadId),
        ),
        documents: prev.documents.filter((doc) => doc.spaceId !== spaceId),
      }));
    },
    [state.chats, state.spaces, state.threads, updateState],
  );

  const createCanvas = useCallback(
    async (projectId: string, spaceId: string, options?: { title?: string }) => {
      const user = ensureUser();
      const existing = state.canvases.filter((c) => c.spaceId === spaceId).length;
      const canvas = await createCanvasService(projectId, spaceId, user.id, existing, {
        title: options?.title,
      });

      updateState((prev) => ({
        ...prev,
        canvases: [...prev.canvases, canvas],
      }));

      return canvas;
    },
    [ensureUser, state.canvases, updateState],
  );

  const createThread = useCallback(
    async (canvasId: string) => {
      const user = ensureUser();
      const canvas = state.canvases.find((c) => c.id === canvasId);
      if (!canvas) {
        throw new Error("Canvas not found");
      }
      const existing = state.threads.filter((t) => t.canvasId === canvasId).length;
      const thread = await createThreadService(canvas, user.id, existing);

      updateState((prev) => ({
        ...prev,
        threads: [...prev.threads, thread],
      }));

      return thread;
    },
    [ensureUser, state.canvases, state.threads, updateState],
  );

  const createChat = useCallback(
    async (projectId: string, spaceId: string, threadId: string) => {
      const user = ensureUser();
      const existing = state.chats.filter((c) => c.threadId === threadId).length;
      const chat = await createChatService(projectId, spaceId, threadId, user.id, existing);

      updateState((prev) => ({
        ...prev,
        chats: [...prev.chats, chat],
      }));

      return chat;
    },
    [ensureUser, state.chats, updateState],
  );

  const placeChatOnCanvas = useCallback(
    async (
      projectId: string,
      spaceId: string,
      point: { x: number; y: number },
      preferredCanvasId: string | null,
      options?: { canvas?: Canvas },
    ) => {
      const user = ensureUser();
      const spaceCanvases = state.canvases.filter((c) => c.spaceId === spaceId);
      const placementCanvasId = resolvePlacementCanvasId(spaceCanvases, preferredCanvasId);
      if (!placementCanvasId) {
        throw new Error("Select a canvas from the sidebar before placing content.");
      }

      const canvas =
        options?.canvas ?? state.canvases.find((c) => c.id === placementCanvasId);
      if (!canvas) {
        throw new Error("Canvas not found");
      }

      const threadIndex = state.threads.filter((t) => t.canvasId === canvas.id).length;
      const thread = await createThreadService(canvas, user.id, threadIndex, {
        x: point.x,
        y: point.y,
      });
      const chat = await createChatService(projectId, spaceId, thread.id, user.id, 0);
      const targetX = point.x - CHAT_WINDOW_WIDTH / 2;
      const targetY = point.y - CHAT_WINDOW_HEIGHT / 2;
      const resolved = resolveChatPosition(chat, targetX, targetY, [chat]);
      const placedChat: Chat = {
        ...chat,
        canvasX: resolved.x,
        canvasY: resolved.y,
        messages: seedMessagesForNewChat(0, { empty: true }),
      };

      updateState((prev) => ({
        ...prev,
        threads: [...prev.threads, thread],
        chats: [...prev.chats, placedChat],
      }));

      return { canvas, thread, chat: placedChat };
    },
    [ensureUser, state.canvases, state.threads, updateState],
  );

  const updateChatPosition = useCallback(
    (chatId: string, canvasX: number, canvasY: number) => {
      updateState((prev) => ({
        ...prev,
        chats: prev.chats.map((chat) =>
          chat.id === chatId
            ? { ...chat, canvasX, canvasY, updatedAt: new Date().toISOString() }
            : chat,
        ),
      }));
    },
    [updateState],
  );

  const updateChatPositions = useCallback(
    (positions: { chatId: string; x: number; y: number }[]) => {
      if (positions.length === 0) return;
      const byId = new Map(positions.map((p) => [p.chatId, p]));
      const updatedAt = new Date().toISOString();
      updateState((prev) => ({
        ...prev,
        chats: prev.chats.map((chat) => {
          const pos = byId.get(chat.id);
          return pos ? { ...chat, canvasX: pos.x, canvasY: pos.y, updatedAt } : chat;
        }),
      }));
    },
    [updateState],
  );

  const updateChatSize = useCallback(
    (chatId: string, canvasWidth: number, canvasHeight: number) => {
      updateState((prev) => ({
        ...prev,
        chats: prev.chats.map((chat) =>
          chat.id === chatId
            ? { ...chat, canvasWidth, canvasHeight, updatedAt: new Date().toISOString() }
            : chat,
        ),
      }));
    },
    [updateState],
  );

  const toggleThreadLock = useCallback(
    (threadId: string) => {
      updateState((prev) => ({
        ...prev,
        threads: prev.threads.map((thread) =>
          thread.id === threadId
            ? {
                ...thread,
                locked: !thread.locked,
                updatedAt: new Date().toISOString(),
              }
            : thread,
        ),
      }));
    },
    [updateState],
  );

  const deleteThread = useCallback(
    (threadId: string) => {
      updateState((prev) => ({
        ...prev,
        threads: prev.threads.filter((thread) => thread.id !== threadId),
        chats: prev.chats.filter((chat) => chat.threadId !== threadId),
      }));
    },
    [updateState],
  );

  const deleteCanvas = useCallback(
    (canvasId: string) => {
      const threadIds = new Set(
        state.threads.filter((thread) => thread.canvasId === canvasId).map((thread) => thread.id),
      );
      state.chats
        .filter((chat) => threadIds.has(chat.threadId))
        .forEach((chat) => cancelPendingReply(chat.id));

      updateState((prev) => ({
        ...prev,
        canvases: prev.canvases.filter((canvas) => canvas.id !== canvasId),
        threads: prev.threads.filter((thread) => thread.canvasId !== canvasId),
        chats: prev.chats.filter((chat) => !threadIds.has(chat.threadId)),
      }));
    },
    [state.chats, state.threads, updateState],
  );

  const deleteChat = useCallback(
    (chatId: string) => {
      cancelPendingReply(chatId);
      updateState((prev) => ({
        ...prev,
        chats: prev.chats.filter((chat) => chat.id !== chatId),
      }));
    },
    [updateState],
  );

  const updateCanvasTitle = useCallback(
    (canvasId: string, title: string) => {
      const nextTitle = title.trim() || DEFAULT_CANVAS_TITLE;
      updateState((prev) => ({
        ...prev,
        canvases: prev.canvases.map((canvas) =>
          canvas.id === canvasId
            ? { ...canvas, title: nextTitle, updatedAt: new Date().toISOString() }
            : canvas,
        ),
      }));
    },
    [updateState],
  );

  const updateThreadTitle = useCallback(
    (threadId: string, title: string) => {
      const nextTitle = title.trim() || DEFAULT_THREAD_TITLE;
      updateState((prev) => ({
        ...prev,
        threads: prev.threads.map((thread) =>
          thread.id === threadId
            ? { ...thread, title: nextTitle, updatedAt: new Date().toISOString() }
            : thread,
        ),
      }));
    },
    [updateState],
  );

  const updateChatTitle = useCallback(
    (chatId: string, title: string) => {
      const nextTitle = title.trim() || DEFAULT_CHAT_TITLE;
      updateState((prev) => ({
        ...prev,
        chats: prev.chats.map((chat) =>
          chat.id === chatId
            ? { ...chat, title: nextTitle, updatedAt: new Date().toISOString() }
            : chat,
        ),
      }));
    },
    [updateState],
  );

  const toggleChatFavorite = useCallback(
    (chatId: string) => {
      updateState((prev) => ({
        ...prev,
        chats: prev.chats.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                isFavorite: !chat.isFavorite,
                updatedAt: new Date().toISOString(),
              }
            : chat,
        ),
      }));
    },
    [updateState],
  );

  const discardDraftChat = useCallback(
    (chatId: string) => {
      const target = state.chats.find((c) => c.id === chatId);
      if (!target?.isDraft) return;
      cancelPendingReply(chatId);
      updateState((prev) => ({
        ...prev,
        chats: prev.chats.filter((chat) => chat.id !== chatId),
      }));
    },
    [state.chats, updateState],
  );

  const discardDraftChatsForCanvas = useCallback(
    (canvasId: string) => {
      const threadIds = new Set(
        state.threads.filter((thread) => thread.canvasId === canvasId).map((thread) => thread.id),
      );
      if (threadIds.size === 0) return;

      updateState((prev) => ({
        ...prev,
        chats: prev.chats.filter((chat) => !(chat.isDraft && threadIds.has(chat.threadId))),
      }));
    },
    [state.threads, updateState],
  );

  const discardDraftChatsForSpace = useCallback(
    (spaceId: string) => {
      updateState((prev) => ({
        ...prev,
        chats: prev.chats.filter((chat) => !(chat.isDraft && chat.spaceId === spaceId)),
      }));
    },
    [updateState],
  );

  const branchChatFromSelection = useCallback(
    async (payload: ChatSelectionActionPayload) => {
      const parentChat = state.chats.find((c) => c.id === payload.chatId);
      if (!parentChat) return null;

      const user = ensureUser();
      const existingCount = state.chats.filter((c) => c.threadId === parentChat.threadId).length;

      const threadChats = state.chats.filter(
        (c) => c.threadId === parentChat.threadId && !c.isDraft,
      );

      let child = await createChatService(
        parentChat.projectId,
        parentChat.spaceId,
        parentChat.threadId,
        user.id,
        existingCount,
        parentChat.id,
      );

      const excerpt = payload.text.trim();
      child = {
        ...placeBranchedChildBesideParent(parentChat, child, threadChats, {
          title: excerpt.slice(0, 48) || child.title,
          sourceExcerpt: excerpt,
        }),
        messages: [],
        isDraft: true,
        draftComposerText: excerpt,
      };

      updateState((prev) => {
        const withoutThreadDrafts = prev.chats.filter(
          (chat) => !(chat.threadId === parentChat.threadId && chat.isDraft),
        );
        return {
          ...prev,
          chats: enforceThreadChatSpacing([...withoutThreadDrafts, child], parentChat.threadId),
        };
      });

      return child;
    },
    [ensureUser, state.chats, updateState],
  );

  const sendChatMessage = useCallback(
    async (chatId: string, content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;

      let chatFound = false;

      flushSync(() => {
        updateState((prev) => {
          const target = prev.chats.find((c) => c.id === chatId);
          if (!target) return prev;

          chatFound = true;
          const threadChats = prev.chats.filter((c) => c.threadId === target.threadId);
          const layoutIndex = Math.max(0, threadChats.findIndex((c) => c.id === chatId));
          const base = getMessagesForPersistence(target, layoutIndex);
          const userMessage = createChatMessage("user", trimmed);
          const committed = {
            ...target,
            isDraft: undefined,
            draftComposerText: undefined,
          };

          return {
            ...prev,
            chats: prev.chats.map((chat) =>
              chat.id !== chatId
                ? chat
                : appendMessage({ ...committed, messages: base }, userMessage),
            ),
          };
        });
      });

      if (!chatFound) return;

      const outcome = await waitForReplyOrCancel(chatId, MOCK_REPLY_DELAY_MS);
      if (outcome !== "completed") return;

      const assistantMessage = createChatMessage("assistant", pickMockAssistantReply());

      updateState((prev) => ({
        ...prev,
        chats: prev.chats.map((chat) =>
          chat.id === chatId ? appendMessage(chat, assistantMessage) : chat,
        ),
      }));
    },
    [updateState],
  );

  const cancelChatReply = useCallback((chatId: string) => {
    cancelPendingReply(chatId);
  }, []);

  const getProject = useCallback(
    (projectId: string) => state.projects.find((p) => p.id === projectId),
    [state.projects],
  );

  const getCanvas = useCallback(
    (canvasId: string) => state.canvases.find((c) => c.id === canvasId),
    [state.canvases],
  );

  const getThread = useCallback(
    (threadId: string) => state.threads.find((t) => t.id === threadId),
    [state.threads],
  );

  const getChat = useCallback(
    (chatId: string) => state.chats.find((c) => c.id === chatId),
    [state.chats],
  );

  const getCanvasesForProject = useCallback(
    (projectId: string) => state.canvases.filter((c) => c.projectId === projectId),
    [state.canvases],
  );

  const getCanvasesForSpace = useCallback(
    (spaceId: string) => state.canvases.filter((c) => c.spaceId === spaceId),
    [state.canvases],
  );

  const getThreadsForCanvas = useCallback(
    (canvasId: string) => state.threads.filter((t) => t.canvasId === canvasId),
    [state.threads],
  );

  const getThreadsForSpace = useCallback(
    (spaceId: string) => state.threads.filter((t) => t.spaceId === spaceId),
    [state.threads],
  );

  const getChatsForThread = useCallback(
    (threadId: string) => state.chats.filter((c) => c.threadId === threadId),
    [state.chats],
  );

  const getSpacesForProject = useCallback(
    (projectId: string) => state.spaces.filter((s) => s.projectId === projectId),
    [state.spaces],
  );

  const getSpace = useCallback(
    (spaceId: string) => state.spaces.find((s) => s.id === spaceId),
    [state.spaces],
  );

  const getDocumentsForSpace = useCallback(
    (spaceId: string) => state.documents.filter((d) => d.spaceId === spaceId),
    [state.documents],
  );

  const getDocument = useCallback(
    (documentId: string) => state.documents.find((d) => d.id === documentId),
    [state.documents],
  );

  const createDocumentFolderFn = useCallback(
    (projectId: string, spaceId: string, parentId: string | null, name?: string) => {
      const spaceDocs = state.documents.filter((d) => d.spaceId === spaceId);
      const folder = createDocumentFolder(
        projectId,
        spaceId,
        parentId,
        name ?? uniqueFolderName(spaceDocs, parentId),
      );
      updateState((prev) => ({
        ...prev,
        documents: [...prev.documents, folder],
      }));
      return folder;
    },
    [state.documents, updateState],
  );

  const createDocumentFileFn = useCallback(
    (projectId: string, spaceId: string, parentId: string | null, name?: string) => {
      const spaceDocs = state.documents.filter((d) => d.spaceId === spaceId);
      const doc = createDocumentFile(
        projectId,
        spaceId,
        parentId,
        name ?? uniqueDocumentName(spaceDocs, parentId),
      );
      updateState((prev) => ({
        ...prev,
        documents: [...prev.documents, doc],
      }));
      return doc;
    },
    [state.documents, updateState],
  );

  const updateDocumentContent = useCallback(
    (documentId: string, content: string) => {
      updateState((prev) => ({
        ...prev,
        documents: prev.documents.map((doc) =>
          doc.id === documentId
            ? { ...doc, content, updatedAt: new Date().toISOString() }
            : doc,
        ),
      }));
    },
    [updateState],
  );

  const updateDocumentMetadata = useCallback(
    (documentId: string, patch: DocumentMetadataPatch) => {
      updateState((prev) => ({
        ...prev,
        documents: prev.documents.map((doc) =>
          doc.id === documentId ? updateDocumentMetadataRecord(doc, patch) : doc,
        ),
      }));
    },
    [updateState],
  );

  const renameDocumentNode = useCallback(
    (documentId: string, name: string) => {
      updateState((prev) => ({
        ...prev,
        documents: prev.documents.map((doc) =>
          doc.id === documentId ? renameDocumentNodeRecord(doc, name) : doc,
        ),
      }));
    },
    [updateState],
  );

  const deleteDocumentNode = useCallback(
    (documentId: string) => {
      updateState((prev) => {
        const removeIds = new Set([documentId, ...collectDescendantIds(prev.documents, documentId)]);
        return {
          ...prev,
          documents: prev.documents.filter((d) => !removeIds.has(d.id)),
        };
      });
    },
    [updateState],
  );

  const setActiveProjectId = useCallback(
    (projectId: string | null) => {
      updateState((prev) => ({ ...prev, activeProjectId: projectId }));
    },
    [updateState],
  );

  const userOwnsProject = useCallback(
    (projectId: string) => {
      const project = state.projects.find((p) => p.id === projectId);
      if (!project || !state.user) return false;
      return project.ownerUserId === state.user.id;
    },
    [state.projects, state.user],
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      ...state,
      ensureUser,
      setOnboardingPhase,
      createProject,
      createSpace,
      updateSpace,
      reorderSpacesInProject,
      deleteSpace,
      createCanvas,
      createThread,
      createChat,
      placeChatOnCanvas,
      updateChatPosition,
      updateChatPositions,
      updateChatSize,
      toggleThreadLock,
      deleteThread,
      deleteCanvas,
      deleteChat,
      updateCanvasTitle,
      updateThreadTitle,
      updateChatTitle,
      toggleChatFavorite,
      branchChatFromSelection,
      discardDraftChat,
      discardDraftChatsForCanvas,
      discardDraftChatsForSpace,
      sendChatMessage,
      cancelChatReply,
      getProject,
      getCanvas,
      getThread,
      getChat,
      getCanvasesForProject,
      getCanvasesForSpace,
      getThreadsForCanvas,
      getThreadsForSpace,
      getChatsForThread,
      getSpacesForProject,
      getSpace,
      getDocumentsForSpace,
      getDocument,
      createDocumentFolder: createDocumentFolderFn,
      createDocumentFile: createDocumentFileFn,
      updateDocumentContent,
      updateDocumentMetadata,
      renameDocumentNode,
      deleteDocumentNode,
      setActiveProjectId,
      userOwnsProject,
    }),
    [
      state,
      ensureUser,
      setOnboardingPhase,
      createProject,
      createSpace,
      updateSpace,
      reorderSpacesInProject,
      deleteSpace,
      createCanvas,
      createThread,
      createChat,
      placeChatOnCanvas,
      updateChatPosition,
      updateChatPositions,
      updateChatSize,
      toggleThreadLock,
      deleteThread,
      deleteCanvas,
      deleteChat,
      updateCanvasTitle,
      updateThreadTitle,
      updateChatTitle,
      toggleChatFavorite,
      branchChatFromSelection,
      discardDraftChat,
      discardDraftChatsForCanvas,
      discardDraftChatsForSpace,
      sendChatMessage,
      cancelChatReply,
      getProject,
      getCanvas,
      getThread,
      getChat,
      getCanvasesForProject,
      getCanvasesForSpace,
      getThreadsForCanvas,
      getThreadsForSpace,
      getChatsForThread,
      getSpacesForProject,
      getSpace,
      getDocumentsForSpace,
      getDocument,
      createDocumentFolderFn,
      createDocumentFileFn,
      updateDocumentContent,
      updateDocumentMetadata,
      renameDocumentNode,
      deleteDocumentNode,
      setActiveProjectId,
      userOwnsProject,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useWorkspace must be used within WorkspaceProvider.");
  }
  return context;
}
