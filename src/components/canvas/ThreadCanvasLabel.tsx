import { useState } from "react";
import { Layers } from "lucide-react";

import { ThreadCanvasMenu } from "@/components/canvas/ThreadCanvasMenu";
import { SidebarInlineRename } from "@/components/layout/SidebarInlineRename";
import { useCanvasZoom } from "@/contexts/CanvasZoomContext";
import { getThreadGroupLabelLayout, type ThreadGroupLayout } from "@/lib/thread-group-layout";
import { getThreadDisplayTitle } from "@/lib/workspace-labels";
import { cn } from "@/lib/utils";
import type { Thread } from "@/types/workspace";

type ThreadCanvasLabelProps = {
  thread: Thread;
  layout: ThreadGroupLayout;
  onRename?: (title: string) => void;
  onDelete?: () => void;
  className?: string;
};

/** Thread icon + title aligned with the dashed frame top-left. */
export function ThreadCanvasLabel({
  thread,
  layout,
  onRename,
  onDelete,
  className,
}: ThreadCanvasLabelProps) {
  const zoom = useCanvasZoom();
  const label = getThreadGroupLabelLayout(layout);
  const [renameTrigger, setRenameTrigger] = useState(0);
  const showMenu = Boolean(onRename || onDelete);

  const counterZoom = zoom > 1 ? 1 / zoom : undefined;
  const chromeScale = counterZoom ? 1 / counterZoom : 1;

  return (
    <div
      data-thread-label
      className={cn(
        "pointer-events-none absolute z-[7] flex w-max max-w-full min-w-0 items-center gap-1 text-sidebar-foreground",
        className,
      )}
      style={{
        left: label.left,
        top: label.top,
        maxWidth: counterZoom ? label.width * chromeScale : label.width,
        height: counterZoom ? label.height * chromeScale : label.height,
      }}
    >
      <div
        className="flex min-w-0 items-center gap-1"
        style={
          counterZoom
            ? {
                zoom: counterZoom,
                width: `${chromeScale * 100}%`,
                height: `${chromeScale * 100}%`,
              }
            : undefined
        }
      >
      <Layers className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
      <div className="pointer-events-auto min-w-0">
        {onRename ? (
          <SidebarInlineRename
            value={getThreadDisplayTitle(thread)}
            onSave={onRename}
            editTrigger={renameTrigger}
            className="truncate text-sm font-medium leading-none"
          />
        ) : (
          <span className="truncate text-sm font-medium leading-none">
            {getThreadDisplayTitle(thread)}
          </span>
        )}
      </div>
      {showMenu ? (
        <div className="pointer-events-auto shrink-0">
          <ThreadCanvasMenu
            onRename={onRename ? () => setRenameTrigger((count) => count + 1) : undefined}
            onDelete={onDelete}
          />
        </div>
      ) : null}
      </div>
    </div>
  );
}
