import {
  CHAT_WINDOW_HEIGHT,
  CHAT_WINDOW_WIDTH,
  isDefaultChatDimensions,
} from "@/lib/chat-canvas-constants";
import { DEFAULT_SPACE_COLOR, DEFAULT_SPACE_ICON } from "@/lib/space-appearance";
import { DEFAULT_SPACE_TYPE } from "@/lib/space-types";
import { applyBranchLayoutToThreadChats } from "@/lib/chat-branch-layout";
import { enforceThreadChatSpacing } from "@/lib/chat-collision";
import { canvasPositionForIndex } from "@/lib/canvas-layout";
import { getThreadLayoutAnchor } from "@/lib/thread-group-layout";
import {
  DEFAULT_THREAD_TITLE,
  normalizeCanvasTitle,
} from "@/lib/workspace-labels";
import { buildChatsForThread } from "@/services/chat-service";
import { createDefaultSpace } from "@/services/space-service";
import type {
  Chat,
  Canvas,
  Project,
  Space,
  Thread,
  WorkspaceState,
} from "@/types/workspace";

const STORAGE_KEY = "tb-prototype:workspace";

/** Matches thread-service vertical stack between threads in one canvas. */
const THREAD_STACK_GAP_Y = 560;

type LegacyThreadRecord = {
  id: string;
  projectId: string;
  spaceId: string;
  createdBy: string;
  title: string;
  threadTitle?: string;
  status?: Thread["status"];
  canvasX: number;
  canvasY: number;
  createdAt: string;
  updatedAt: string;
  canvasId?: string;
};

type ParsedWorkspace = Partial<WorkspaceState> & {
  threads?: (Thread | LegacyThreadRecord)[];
  /** @deprecated Renamed to `canvases`. */
  clusters?: Canvas[];
};

export const emptyWorkspaceState = (): WorkspaceState => ({
  user: null,
  projects: [],
  contextItems: [],
  canvases: [],
  threads: [],
  chats: [],
  spaces: [],
  documents: [],
  onboardingCompleted: false,
  onboardingPhase: "intro",
  activeProjectId: null,
});

function ensureSpacesForProjects(projects: Project[], spaces: WorkspaceState["spaces"]) {
  const next = [...spaces];
  for (const project of projects) {
    const hasAny = next.some((s) => s.projectId === project.id);
    if (!hasAny) {
      next.push(createDefaultSpace(project.id));
    }
  }
  return next;
}

function migrateLegacyThreadsToCanvases(
  legacyThreads: LegacyThreadRecord[],
  spaces: WorkspaceState["spaces"],
): { canvases: Canvas[]; threads: Thread[] } {
  const canvases: Canvas[] = [];
  const threads: Thread[] = [];

  for (const [index, legacy] of legacyThreads.entries()) {
    if (legacy.canvasId) {
      continue;
    }

    const space =
      spaces.find((s) => s.id === legacy.spaceId) ??
      spaces.find((s) => s.projectId === legacy.projectId && s.isDefault) ??
      spaces.find((s) => s.projectId === legacy.projectId);
    const pos = canvasPositionForIndex(index);

    const canvas: Canvas = {
      id: legacy.id,
      projectId: legacy.projectId,
      spaceId: legacy.spaceId ?? space?.id ?? "",
      createdBy: legacy.createdBy,
      title: normalizeCanvasTitle(legacy.title),
      status: legacy.status ?? "active",
      canvasX: legacy.canvasX ?? pos.x,
      canvasY: legacy.canvasY ?? pos.y,
      createdAt: legacy.createdAt,
      updatedAt: legacy.updatedAt,
    };

    const thread: Thread = {
      id: crypto.randomUUID(),
      projectId: canvas.projectId,
      spaceId: canvas.spaceId,
      canvasId: canvas.id,
      createdBy: legacy.createdBy,
      title: legacy.threadTitle?.trim() || DEFAULT_THREAD_TITLE,
      status: "active",
      canvasX: legacy.canvasX ?? pos.x,
      canvasY: legacy.canvasY ?? pos.y,
      createdAt: legacy.createdAt,
      updatedAt: legacy.updatedAt,
    };

    canvases.push(canvas);
    threads.push(thread);
  }

  return { canvases, threads };
}

function remapChatsToMigratedThreads(
  chats: Chat[],
  legacyThreads: LegacyThreadRecord[],
  threads: Thread[],
): Chat[] {
  const threadIdByLegacyId = new Map<string, string>();

  for (const legacy of legacyThreads) {
    if (legacy.canvasId) continue;
    const thread = threads.find((t) => t.canvasId === legacy.id);
    if (thread) {
      threadIdByLegacyId.set(legacy.id, thread.id);
    }
  }

  return chats.map((chat) => {
    const nextThreadId = threadIdByLegacyId.get(chat.threadId);
    return nextThreadId ? { ...chat, threadId: nextThreadId } : chat;
  });
}

function migrateThreadsToSpaces(threads: Thread[], spaces: WorkspaceState["spaces"]): Thread[] {
  return threads.map((thread, index) => {
    if (thread.spaceId) {
      return {
        ...thread,
        canvasX: thread.canvasX ?? canvasPositionForIndex(index).x,
        canvasY: thread.canvasY ?? canvasPositionForIndex(index).y,
      };
    }
    const space =
      spaces.find((s) => s.projectId === thread.projectId && s.isDefault) ??
      spaces.find((s) => s.projectId === thread.projectId);
    const pos = canvasPositionForIndex(index);
    return {
      ...thread,
      spaceId: space?.id ?? "",
      canvasX: pos.x,
      canvasY: pos.y,
    };
  });
}

function migrateCanvasesToSpaces(canvases: Canvas[], spaces: WorkspaceState["spaces"]): Canvas[] {
  return canvases.map((canvas, index) => {
    if (canvas.spaceId) {
      return {
        ...canvas,
        canvasX: canvas.canvasX ?? canvasPositionForIndex(index).x,
        canvasY: canvas.canvasY ?? canvasPositionForIndex(index).y,
      };
    }
    const space =
      spaces.find((s) => s.projectId === canvas.projectId && s.isDefault) ??
      spaces.find((s) => s.projectId === canvas.projectId);
    const pos = canvasPositionForIndex(index);
    return {
      ...canvas,
      spaceId: space?.id ?? "",
      canvasX: pos.x,
      canvasY: pos.y,
    };
  });
}

function ensureChatsForThreads(
  canvases: Canvas[],
  threads: Thread[],
  chats: Chat[],
  createdBy: string,
): Chat[] {
  let next = [...chats];
  const canvasById = new Map(canvases.map((c) => [c.id, c]));

  for (const thread of threads) {
    const forThread = next.filter((c) => c.threadId === thread.id);
    const canvas = canvasById.get(thread.canvasId);
    if (!canvas) continue;

    const anchor = getThreadLayoutAnchor(thread, canvas);
    const additions = buildChatsForThread(
      thread.projectId,
      thread.spaceId,
      thread.id,
      createdBy,
      forThread,
      anchor.x,
      anchor.y,
      0,
    );
    if (additions.length > 0) {
      next = [...next, ...additions];
    }
  }
  return next;
}

function migrateSpaceAppearance(spaces: Space[]): Space[] {
  return spaces.map((space) => ({
    ...space,
    type: space.type ?? DEFAULT_SPACE_TYPE,
    icon: space.icon ?? DEFAULT_SPACE_ICON,
    color: space.color ?? DEFAULT_SPACE_COLOR,
  }));
}

function migrateChatDimensions(chats: Chat[]): Chat[] {
  return chats.map((chat) => {
    const width = chat.canvasWidth ?? CHAT_WINDOW_WIDTH;
    const height = chat.canvasHeight ?? CHAT_WINDOW_HEIGHT;
    if (isDefaultChatDimensions(width, height)) {
      return {
        ...chat,
        canvasWidth: CHAT_WINDOW_WIDTH,
        canvasHeight: CHAT_WINDOW_HEIGHT,
      };
    }
    return {
      ...chat,
      canvasWidth: width,
      canvasHeight: height,
    };
  });
}

function threadsNeedAnchorStack(canvasThreads: Thread[], canvas: Canvas): boolean {
  if (canvasThreads.length < 2) return false;
  const anchors = canvasThreads.map((t) => ({
    x: t.canvasX ?? canvas.canvasX,
    y: t.canvasY ?? canvas.canvasY,
  }));
  for (let i = 0; i < anchors.length; i++) {
    for (let j = i + 1; j < anchors.length; j++) {
      const dx = anchors[i].x - anchors[j].x;
      const dy = anchors[i].y - anchors[j].y;
      if (dx * dx + dy * dy < 120 * 120) return true;
    }
  }
  return false;
}

function stackOverlappingThreadAnchors(canvases: Canvas[], threads: Thread[]): Thread[] {
  const byCanvas = new Map<string, Thread[]>();
  for (const thread of threads) {
    const list = byCanvas.get(thread.canvasId) ?? [];
    list.push(thread);
    byCanvas.set(thread.canvasId, list);
  }

  const anchorByThreadId = new Map<string, { x: number; y: number }>();

  for (const canvas of canvases) {
    const canvasThreads = (byCanvas.get(canvas.id) ?? []).sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    );
    if (!threadsNeedAnchorStack(canvasThreads, canvas)) continue;

    canvasThreads.forEach((thread, index) => {
      anchorByThreadId.set(thread.id, {
        x: canvas.canvasX,
        y: canvas.canvasY + index * THREAD_STACK_GAP_Y,
      });
    });
  }

  if (anchorByThreadId.size === 0) return threads;

  return threads.map((thread) => {
    const anchor = anchorByThreadId.get(thread.id);
    return anchor ? { ...thread, canvasX: anchor.x, canvasY: anchor.y } : thread;
  });
}

function migrateChatBranches(
  canvases: Canvas[],
  threads: Thread[],
  chats: Chat[],
): Chat[] {
  let next = chats;
  const canvasById = new Map(canvases.map((c) => [c.id, c]));

  for (const thread of threads) {
    const forThread = next.filter((c) => c.threadId === thread.id);
    const canvas = canvasById.get(thread.canvasId);
    if (!canvas) continue;

    const anchor = getThreadLayoutAnchor(thread, canvas);
    const needsBranchMigration =
      forThread.length > 0 && forThread.some((c) => !("parentChatId" in c));
    if (needsBranchMigration) {
      next = applyBranchLayoutToThreadChats(next, thread.id, anchor.x, anchor.y);
    } else if (forThread.length > 0) {
      next = enforceThreadChatSpacing(next, thread.id);
    }
  }
  return next;
}

function normalizeOnboardingPhase(parsed: WorkspaceState): WorkspaceState["onboardingPhase"] {
  if (parsed.onboardingCompleted) return "complete";
  if (parsed.onboardingPhase === "create_project") return "create_project";
  return "intro";
}

function readPersistedWorkspaceRaw(): string | null {
  const fromLocal = localStorage.getItem(STORAGE_KEY);
  if (fromLocal) return fromLocal;

  const fromSession = sessionStorage.getItem(STORAGE_KEY);
  if (!fromSession) return null;

  try {
    localStorage.setItem(STORAGE_KEY, fromSession);
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Keep session copy if localStorage is unavailable.
  }
  return fromSession;
}

export function loadWorkspaceState(): WorkspaceState {
  try {
    const raw = readPersistedWorkspaceRaw();
    if (!raw) return emptyWorkspaceState();
    const parsed = JSON.parse(raw) as ParsedWorkspace;
    const merged = {
      ...emptyWorkspaceState(),
      ...parsed,
      projects: parsed.projects ?? [],
      contextItems: parsed.contextItems ?? [],
      canvases: parsed.canvases ?? parsed.clusters ?? [],
      threads: (parsed.threads ?? []).map((thread) => {
        const record = thread as Thread & { clusterId?: string };
        return {
          ...record,
          canvasId: record.canvasId ?? record.clusterId ?? "",
        };
      }),
      chats: parsed.chats ?? [],
      spaces: parsed.spaces ?? [],
      documents: parsed.documents ?? [],
    };

    let spaces = ensureSpacesForProjects(merged.projects, merged.spaces ?? []);
    spaces = migrateSpaceAppearance(spaces);
    let documents = merged.documents ?? [];
    const legacyThreads = (parsed.threads ?? []) as LegacyThreadRecord[];
    const needsCanvasMigration =
      merged.canvases.length === 0 &&
      legacyThreads.length > 0 &&
      legacyThreads.some((t) => !t.canvasId);

    let canvases = [...merged.canvases];
    let threads = [...(merged.threads as Thread[])];
    let chats = [...merged.chats];

    if (needsCanvasMigration) {
      const migrated = migrateLegacyThreadsToCanvases(legacyThreads, spaces);
      canvases = migrated.canvases;
      threads = migrated.threads;
      chats = remapChatsToMigratedThreads(chats, legacyThreads, threads);
    } else {
      threads = threads.filter((t) => Boolean(t.canvasId));
    }

    canvases = migrateCanvasesToSpaces(canvases, spaces);
    threads = migrateThreadsToSpaces(threads, spaces);
    threads = stackOverlappingThreadAnchors(canvases, threads);

    const createdBy = merged.user?.id ?? "prototype-user";
    chats = migrateChatDimensions(ensureChatsForThreads(canvases, threads, chats, createdBy));
    chats = migrateChatBranches(canvases, threads, chats);

    return {
      ...merged,
      spaces,
      canvases,
      threads,
      chats,
      documents,
      onboardingPhase: normalizeOnboardingPhase(merged),
    };
  } catch {
    return emptyWorkspaceState();
  }
}

export function saveWorkspaceState(state: WorkspaceState): void {
  const serialized = JSON.stringify(state);
  localStorage.setItem(STORAGE_KEY, serialized);
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore cleanup errors.
  }
}

export function clearWorkspaceState(): void {
  localStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(STORAGE_KEY);
}
