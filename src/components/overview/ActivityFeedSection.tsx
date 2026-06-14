import { FolderKanban, MessageSquare, MessagesSquare, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

import { formatRelativeTime } from "@/lib/overview";
import { projectOverviewPath, spacePath, threadPath } from "@/lib/onboarding-routes";
import type { ActivityEntry, ActivityKind } from "@/types/overview";

const ACTIVITY_ICONS: Record<ActivityKind, typeof FolderKanban> = {
  project_created: FolderKanban,
  thread_created: MessageSquare,
  chat_created: MessagesSquare,
  context_added: Sparkles,
};

type ActivityFeedSectionProps = {
  activities: ActivityEntry[];
};

function activityHref(entry: ActivityEntry): string | null {
  if (
    (entry.kind === "chat_created" || entry.kind === "thread_created") &&
    entry.projectId &&
    entry.spaceId &&
    entry.threadId
  ) {
    return threadPath(entry.projectId, entry.spaceId, entry.threadId);
  }
  if (entry.projectId && entry.spaceId) {
    return spacePath(entry.projectId, entry.spaceId);
  }
  if (entry.projectId) {
    return projectOverviewPath(entry.projectId);
  }
  return null;
}

export function ActivityFeedSection({ activities }: ActivityFeedSectionProps) {
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">Latest activity</h2>

      {activities.length === 0 ? (
        <div className="rounded-lg border border-dashed bg-muted/20 px-6 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            No activity yet. Create a project and open a space to start canvases and chats.
          </p>
        </div>
      ) : (
        <ul className="rounded-lg border bg-card divide-y">
          {activities.map((entry) => {
            const Icon = ACTIVITY_ICONS[entry.kind];
            const href = activityHref(entry);
            const content = (
              <>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted">
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{entry.title}</p>
                  {entry.description && (
                    <p className="truncate text-sm text-muted-foreground">{entry.description}</p>
                  )}
                  {entry.projectName && (
                    <p className="mt-0.5 text-xs text-muted-foreground">{entry.projectName}</p>
                  )}
                </div>
                <time className="shrink-0 text-xs text-muted-foreground" dateTime={entry.occurredAt}>
                  {formatRelativeTime(entry.occurredAt)}
                </time>
              </>
            );

            return (
              <li key={entry.id}>
                {href ? (
                  <Link
                    to={href}
                    className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="flex items-start gap-3 px-4 py-3">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
