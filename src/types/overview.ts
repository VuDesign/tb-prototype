export type ActivityKind =
  | "project_created"
  | "thread_created"
  | "chat_created"
  | "context_added";

export type ActivityEntry = {
  id: string;
  kind: ActivityKind;
  title: string;
  description?: string;
  projectId?: string;
  projectName?: string;
  spaceId?: string;
  threadId?: string;
  occurredAt: string;
};

export type TokenPeriod = "today" | "this_week" | "this_month";

export type TokenSpendingSummary = {
  period: TokenPeriod;
  used: number;
  limit: number;
  /** Tokens used in the previous period (for comparison). */
  previousPeriodUsed: number;
  /** Breakdown by project for the current period. */
  byProject: { projectId: string; projectName: string; tokens: number }[];
};
