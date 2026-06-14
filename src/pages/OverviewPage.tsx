import { useMemo } from "react";

import { ActivityFeedSection } from "@/components/overview/ActivityFeedSection";
import { TokenSpendingSection } from "@/components/overview/TokenSpendingSection";
import { PageHeader } from "@/components/layout/PageHeader";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { buildActivityFeed, buildTokenSpendingSummary } from "@/lib/overview";

export default function OverviewPage() {
  const { projects, canvases, threads, chats, spaces, contextItems } = useWorkspace();

  const tokenSummary = useMemo(
    () => buildTokenSpendingSummary(projects, canvases, threads, contextItems),
    [projects, canvases, threads, contextItems],
  );

  const activities = useMemo(
    () => buildActivityFeed(projects, canvases, threads, contextItems, chats, spaces),
    [projects, canvases, threads, contextItems, chats, spaces],
  );

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <PageHeader
        title="Overview"
        description="Token spending across your workspace and your latest activity."
      />
      <TokenSpendingSection summary={tokenSummary} />
      <ActivityFeedSection activities={activities} />
    </div>
  );
}
