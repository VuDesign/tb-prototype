import { DEFAULT_THREAD_TITLE } from "@/lib/workspace-labels";
import type { Canvas, Thread } from "@/types/workspace";

const MOCK_DELAY_MS = 400;

/** Vertical gap between thread anchors inside one canvas (branch tree height + margin). */
const THREAD_STACK_GAP_Y = 560;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nowIso(): string {
  return new Date().toISOString();
}

export class ThreadCreationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ThreadCreationError";
  }
}

export async function createThread(
  canvas: Canvas,
  createdBy: string,
  layoutIndex: number,
  anchor?: { x: number; y: number },
): Promise<Thread> {
  if (!canvas.id) {
    throw new ThreadCreationError("Canvas is required to create a thread.");
  }
  await delay(MOCK_DELAY_MS);

  const timestamp = nowIso();
  const canvasX = anchor?.x ?? canvas.canvasX;
  const canvasY = anchor?.y ?? canvas.canvasY + layoutIndex * THREAD_STACK_GAP_Y;

  return {
    id: crypto.randomUUID(),
    projectId: canvas.projectId,
    spaceId: canvas.spaceId,
    canvasId: canvas.id,
    createdBy,
    title: DEFAULT_THREAD_TITLE,
    status: "active",
    canvasX,
    canvasY,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
