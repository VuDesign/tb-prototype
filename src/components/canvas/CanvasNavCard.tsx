import { ChevronDown, Layers } from "lucide-react";

import { getCanvasDisplayTitle } from "@/lib/workspace-labels";
import { cn } from "@/lib/utils";
import type { Canvas } from "@/types/workspace";

type CanvasNavCardProps = {
  canvas: Canvas;
  threadCount: number;
  chatCount: number;
  onExpand: () => void;
  style?: React.CSSProperties;
};

export function CanvasNavCard({
  canvas,
  threadCount,
  chatCount,
  onExpand,
  style,
}: CanvasNavCardProps) {
  return (
    <div
      data-canvas-item
      className={cn(
        "absolute z-20 w-64 cursor-pointer rounded-lg border bg-card shadow-sm transition-shadow",
        "hover:border-primary/40 hover:shadow-md",
      )}
      style={style}
      onClick={onExpand}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onExpand();
        }
      }}
      role="button"
      tabIndex={0}
    >
      <div className="flex items-start gap-2 px-3 py-2">
        <Layers className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{getCanvasDisplayTitle(canvas)}</p>
          <p className="truncate text-xs text-muted-foreground">
            Canvas · {threadCount} thread{threadCount === 1 ? "" : "s"} · {chatCount} chat
            {chatCount === 1 ? "" : "s"}
          </p>
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
      </div>
    </div>
  );
}
