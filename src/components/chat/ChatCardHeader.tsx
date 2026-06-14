import { useState } from "react";
import { ChevronDown, Maximize2, MessageSquare, Minimize2, Star } from "lucide-react";
import type { MouseEvent, PointerEvent } from "react";

import { ChatCardMoreMenu } from "@/components/chat/ChatCardMoreMenu";
import { SidebarInlineRename } from "@/components/layout/SidebarInlineRename";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ChatCardHeaderProps = {
  title: string;
  isFavorite?: boolean;
  detailsOpen: boolean;
  onDetailsOpenChange: (open: boolean) => void;
  onHeaderPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  onHeaderDoubleClick?: (event: MouseEvent<HTMLElement>) => void;
  onExpandClick?: () => void;
  onCollapseClick?: () => void;
  onRename?: (title: string) => void;
  onDelete?: () => void;
  onToggleFavorite?: () => void;
};

export function ChatCardHeader({
  title,
  isFavorite,
  detailsOpen,
  onDetailsOpenChange,
  onHeaderPointerDown,
  onHeaderDoubleClick,
  onExpandClick,
  onCollapseClick,
  onRename,
  onDelete,
  onToggleFavorite,
}: ChatCardHeaderProps) {
  const [renameTrigger, setRenameTrigger] = useState(0);
  const showCollapse = Boolean(onCollapseClick);
  const showExpand = Boolean(onExpandClick);
  const showMenu = Boolean(onRename || onDelete || onToggleFavorite);

  return (
    <header className="relative z-30 shrink-0 border-b bg-card">
      <div className="flex h-14 items-center gap-1 pl-2.5 pr-1">
        <div
          data-drag-handle={onHeaderPointerDown ? true : undefined}
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2",
            onHeaderPointerDown && "cursor-grab touch-none active:cursor-grabbing",
          )}
          onPointerDown={onHeaderPointerDown}
          onDoubleClick={(e) => {
            e.stopPropagation();
            onHeaderDoubleClick?.(e);
          }}
        >
          <span
            className="flex size-6 shrink-0 items-center justify-center text-muted-foreground"
            aria-hidden
          >
            {isFavorite ? (
              <Star className="size-4 fill-amber-400 text-amber-400" />
            ) : (
              <MessageSquare className="size-4" />
            )}
          </span>
          <div className="flex min-w-0 flex-1 items-center gap-0.5">
            {onRename ? (
              <SidebarInlineRename
                value={title}
                onSave={onRename}
                editTrigger={renameTrigger}
                className="min-w-0 flex-1 truncate text-sm font-medium leading-tight"
              />
            ) : (
              <p className="min-w-0 flex-1 truncate text-sm font-medium leading-tight">{title}</p>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0"
              aria-label={detailsOpen ? "Hide chat details" : "Show chat details"}
              aria-expanded={detailsOpen}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onDetailsOpenChange(!detailsOpen);
              }}
            >
              <ChevronDown
                className={cn("h-4 w-4 transition-transform", detailsOpen && "rotate-180")}
              />
            </Button>
          </div>
        </div>
        {showCollapse ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0"
            aria-label="Back to canvas overview"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onCollapseClick?.();
            }}
          >
            <Minimize2 className="h-4 w-4" />
          </Button>
        ) : null}
        {showExpand ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            data-chat-chrome
            className="h-7 w-7 shrink-0"
            aria-label="Expand chat"
            onPointerDown={(e) => {
              e.stopPropagation();
              onExpandClick?.();
            }}
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        ) : null}
        {showMenu ? (
          <ChatCardMoreMenu
            onRename={onRename ? () => setRenameTrigger((count) => count + 1) : undefined}
            onDelete={onDelete}
            isFavorite={isFavorite}
            onToggleFavorite={onToggleFavorite}
          />
        ) : null}
      </div>
    </header>
  );
}
