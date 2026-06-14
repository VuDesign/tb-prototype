import { Check, Cloud, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

export type DocumentSaveStatus = "saved" | "saving" | "unsaved";

type DocumentSaveIndicatorProps = {
  status: DocumentSaveStatus;
  className?: string;
};

const STATUS_CONFIG: Record<
  DocumentSaveStatus,
  { label: string; icon: typeof Check; className: string }
> = {
  saved: {
    label: "Saved",
    icon: Check,
    className: "text-muted-foreground",
  },
  saving: {
    label: "Saving…",
    icon: Loader2,
    className: "text-muted-foreground",
  },
  unsaved: {
    label: "Unsaved changes",
    icon: Cloud,
    className: "text-amber-600",
  },
};

export function DocumentSaveIndicator({ status, className }: DocumentSaveIndicatorProps) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "flex shrink-0 items-center gap-1.5 text-xs",
        config.className,
        className,
      )}
      aria-live="polite"
      aria-label={config.label}
    >
      <Icon
        className={cn("size-3.5 shrink-0", status === "saving" && "animate-spin")}
        aria-hidden
      />
      {config.label}
    </span>
  );
}
