import type { Chat, ChatMessage, WorkspaceUser } from "@/types/workspace";

const SUMMARY_PREVIEW_MAX_LENGTH = 160;

const PLACEHOLDER_MESSAGES = new Set([
  "Send a message to start this chat. Everything stays in your browser for this prototype.",
]);

export type ChatSummaryKind = "stored" | "preview" | "none";

export type ChatCardMetadata = {
  createdByName: string;
  createdAtLabel: string;
  updatedAtLabel: string;
  contributors: string[];
  summary: string | null;
  summaryKind: ChatSummaryKind;
};

function formatChatTimestamp(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function resolveUserDisplayName(userId: string, user: WorkspaceUser | null): string {
  if (user && user.id === userId) return user.name;
  return "Unknown user";
}

function truncateSummary(text: string, maxLength: number): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength - 1).trimEnd()}…`;
}

function isSubstantiveMessage(message: ChatMessage): boolean {
  const content = message.content.trim();
  if (!content || PLACEHOLDER_MESSAGES.has(content)) return false;
  return true;
}

function buildSummaryPreview(messages: ChatMessage[]): string | null {
  const userMessage = messages.find((message) => message.role === "user" && isSubstantiveMessage(message));
  if (userMessage) {
    return truncateSummary(userMessage.content, SUMMARY_PREVIEW_MAX_LENGTH);
  }

  const assistantMessage = messages.find(
    (message) => message.role === "assistant" && isSubstantiveMessage(message),
  );
  if (assistantMessage) {
    return truncateSummary(assistantMessage.content, SUMMARY_PREVIEW_MAX_LENGTH);
  }

  return null;
}

export function buildChatCardMetadata(
  chat: Chat,
  messages: ChatMessage[],
  user: WorkspaceUser | null,
): ChatCardMetadata {
  const createdByName = resolveUserDisplayName(chat.createdBy, user);

  const contributorIds = new Set<string>([chat.createdBy]);
  for (const message of messages) {
    if (message.role === "user") {
      contributorIds.add(chat.createdBy);
    }
  }

  const contributors = [...contributorIds].map((id) => resolveUserDisplayName(id, user));

  const storedSummary = chat.summary?.trim();
  let summary: string | null = null;
  let summaryKind: ChatSummaryKind = "none";

  if (storedSummary) {
    summary = storedSummary;
    summaryKind = "stored";
  } else {
    const preview = buildSummaryPreview(messages);
    if (preview) {
      summary = preview;
      summaryKind = "preview";
    }
  }

  return {
    createdByName,
    createdAtLabel: formatChatTimestamp(chat.createdAt),
    updatedAtLabel: formatChatTimestamp(chat.updatedAt),
    contributors,
    summary,
    summaryKind,
  };
}
