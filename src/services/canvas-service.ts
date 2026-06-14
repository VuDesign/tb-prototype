import { canvasPositionForIndex } from "@/lib/canvas-layout";
import { DEFAULT_CANVAS_TITLE } from "@/lib/workspace-labels";
import type { Canvas } from "@/types/workspace";

const MOCK_DELAY_MS = 500;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nowIso(): string {
  return new Date().toISOString();
}

export class CanvasCreationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CanvasCreationError";
  }
}

export async function createCanvas(
  projectId: string,
  spaceId: string,
  createdBy: string,
  layoutIndex: number,
  options?: { position?: { x: number; y: number }; title?: string },
): Promise<Canvas> {
  if (!projectId || !spaceId) {
    throw new CanvasCreationError("Project and space are required to create a canvas.");
  }
  await delay(MOCK_DELAY_MS);

  const timestamp = nowIso();
  const { x, y } = options?.position ?? canvasPositionForIndex(layoutIndex);
  const title = options?.title?.trim() || DEFAULT_CANVAS_TITLE;

  return {
    id: crypto.randomUUID(),
    projectId,
    spaceId,
    createdBy,
    title,
    status: "active",
    canvasX: x,
    canvasY: y,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}
