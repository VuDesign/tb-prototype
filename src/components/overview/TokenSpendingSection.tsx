import { Coins, TrendingUp } from "lucide-react";

import { formatTokenCount } from "@/lib/overview";
import type { TokenSpendingSummary } from "@/types/overview";

type TokenSpendingSectionProps = {
  summary: TokenSpendingSummary;
};

export function TokenSpendingSection({ summary }: TokenSpendingSectionProps) {
  const percentUsed = summary.limit > 0 ? Math.min(100, (summary.used / summary.limit) * 100) : 0;
  const delta = summary.used - summary.previousPeriodUsed;
  const deltaLabel =
    delta === 0
      ? "Same as last period"
      : delta > 0
        ? `+${formatTokenCount(delta)} vs last period`
        : `${formatTokenCount(Math.abs(delta))} less than last period`;

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <Coins className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold">Token spending</h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Used this month</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{formatTokenCount(summary.used)}</p>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <TrendingUp className="h-3 w-3" />
            {deltaLabel}
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Monthly limit</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{formatTokenCount(summary.limit)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{percentUsed.toFixed(0)}% consumed</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Remaining</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {formatTokenCount(Math.max(0, summary.limit - summary.used))}
          </p>
        </div>
      </div>

      <div className="rounded-lg border bg-card p-4">
        <div className="mb-2 flex justify-between text-sm">
          <span className="text-muted-foreground">Monthly usage</span>
          <span className="font-medium tabular-nums">
            {formatTokenCount(summary.used)} / {formatTokenCount(summary.limit)}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${percentUsed}%` }}
          />
        </div>
      </div>

      {summary.byProject.length > 0 ? (
        <div className="rounded-lg border bg-card">
          <p className="border-b px-4 py-3 text-sm font-medium">By project</p>
          <ul className="divide-y">
            {summary.byProject.map((row) => {
              const rowPercent = summary.used > 0 ? (row.tokens / summary.used) * 100 : 0;
              return (
                <li key={row.projectId} className="flex items-center gap-4 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{row.projectName}</p>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary/70"
                        style={{ width: `${rowPercent}%` }}
                      />
                    </div>
                  </div>
                  <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                    {formatTokenCount(row.tokens)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Token usage by project will appear after you create a Project and start Threads.
        </p>
      )}
    </section>
  );
}
