import type { ActivityEntry } from "@/types/overview";
import type { TokenSpendingSummary } from "@/types/overview";
import type { Chat, Canvas, ContextItem, Project, Space, Thread } from "@/types/workspace";
import { getCanvasDisplayTitle } from "@/lib/workspace-labels";

const MONTHLY_TOKEN_LIMIT = 500_000;
const AVG_TOKENS_PER_THREAD = 12_400;
const AVG_TOKENS_PROJECT_SETUP = 2_100;
const AVG_TOKENS_CONTEXT = 3_800;

function parseDate(iso: string): Date {
  return new Date(iso);
}

export function formatRelativeTime(iso: string): string {
  const then = parseDate(iso).getTime();
  const diffMs = Date.now() - then;
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return parseDate(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatTokenCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function buildActivityFeed(
  projects: Project[],
  canvases: Canvas[],
  threads: Thread[],
  contextItems: ContextItem[],
  chats: Chat[] = [],
  spaces: Space[] = [],
): ActivityEntry[] {
  const projectNames = new Map(projects.map((p) => [p.id, p.name]));
  const spaceNames = new Map(spaces.map((s) => [s.id, s.name]));

  const entries: ActivityEntry[] = [];

  for (const project of projects) {
    entries.push({
      id: `project-${project.id}`,
      kind: "project_created",
      title: "Project created",
      description: project.description || undefined,
      projectId: project.id,
      projectName: project.name,
      occurredAt: project.createdAt,
    });
  }

  for (const item of contextItems) {
    entries.push({
      id: `context-${item.id}`,
      kind: "context_added",
      title: "Starting context added",
      description: "Onboarding context saved for AI",
      projectId: item.projectId,
      projectName: projectNames.get(item.projectId),
      occurredAt: item.createdAt,
    });
  }

  for (const canvas of canvases) {
    const spaceName = spaceNames.get(canvas.spaceId);
    entries.push({
      id: `canvas-${canvas.id}`,
      kind: "thread_created",
      title: getCanvasDisplayTitle(canvas),
      description: spaceName ? `Canvas in ${spaceName}` : "Canvas created",
      projectId: canvas.projectId,
      projectName: projectNames.get(canvas.projectId),
      spaceId: canvas.spaceId,
      threadId: canvas.id,
      occurredAt: canvas.createdAt,
    });
  }

  for (const thread of threads) {
    const spaceName = spaceNames.get(thread.spaceId);
    entries.push({
      id: `thread-${thread.id}`,
      kind: "chat_created",
      title: thread.title,
      description: spaceName ? `Thread in ${spaceName}` : "Thread created",
      projectId: thread.projectId,
      projectName: projectNames.get(thread.projectId),
      spaceId: thread.spaceId,
      threadId: thread.id,
      occurredAt: thread.createdAt,
    });
  }

  for (const chat of chats) {
    entries.push({
      id: `chat-${chat.id}`,
      kind: "chat_created",
      title: chat.title,
      description: "Chat started on thread",
      projectId: chat.projectId,
      projectName: projectNames.get(chat.projectId),
      spaceId: chat.spaceId,
      threadId: chat.threadId,
      occurredAt: chat.createdAt,
    });
  }

  return entries.sort(
    (a, b) => parseDate(b.occurredAt).getTime() - parseDate(a.occurredAt).getTime(),
  );
}

/** Prototype: estimate token usage from workspace activity. */
export function buildTokenSpendingSummary(
  projects: Project[],
  canvases: Canvas[],
  threads: Thread[],
  contextItems: ContextItem[] = [],
): TokenSpendingSummary {
  const byProject = projects.map((project) => {
    const projectCanvases = canvases.filter((c) => c.projectId === project.id);
    const projectThreads = threads.filter((t) => t.projectId === project.id);
    const projectContextCount = contextItems.filter((c) => c.projectId === project.id).length;
    const tokens =
      AVG_TOKENS_PROJECT_SETUP +
      projectCanvases.length * AVG_TOKENS_PER_THREAD +
      projectThreads.length * Math.round(AVG_TOKENS_PER_THREAD * 0.4) +
      projectContextCount * AVG_TOKENS_CONTEXT;
    return {
      projectId: project.id,
      projectName: project.name,
      tokens,
    };
  });

  const used = byProject.reduce((sum, row) => sum + row.tokens, 0);
  const threadShare =
    canvases.length * AVG_TOKENS_PER_THREAD + threads.length * Math.round(AVG_TOKENS_PER_THREAD * 0.4);
  const previousPeriodUsed = Math.max(0, Math.round(used * 0.72 - threadShare * 0.3));

  return {
    period: "this_month",
    used,
    limit: MONTHLY_TOKEN_LIMIT,
    previousPeriodUsed,
    byProject: byProject.sort((a, b) => b.tokens - a.tokens),
  };
}
