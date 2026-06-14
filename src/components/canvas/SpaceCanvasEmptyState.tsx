import { FileText, Import, MessageSquare } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const actionButtonClass =
  "h-8 w-8 rounded-md border bg-background/95 shadow-sm backdrop-blur-sm transition-colors hover:bg-accent hover:text-accent-foreground";

export type SpaceCanvasEmptyScope = "space" | "canvas";

export type SpaceCanvasEmptyStateProps = {
  /** `space` = no canvas selected; `canvas` = selected canvas has no chats yet. */
  scope: SpaceCanvasEmptyScope;
  onStartChat: () => void;
  onPlaceDocument: () => void;
  onOpenUpload: () => void;
  chatDisabled?: boolean;
  documentActive?: boolean;
};

const EMPTY_COPY: Record<SpaceCanvasEmptyScope, string> = {
  space:
    "Select a canvas from the sidebar or create one with New Canvas. Then use the actions below to get started.",
  canvas:
    "This canvas is empty. Use the actions below to place a chat, thread, or document. Threads and chats only appear on the canvas — switch canvases from the sidebar.",
};

export function SpaceCanvasEmptyState({
  scope,
  onStartChat,
  onPlaceDocument,
  onOpenUpload,
  chatDisabled,
  documentActive,
}: SpaceCanvasEmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-4">
      <p className="max-w-md text-sm text-muted-foreground">{EMPTY_COPY[scope]}</p>
      <div
        role="toolbar"
        aria-label="Add content to space"
        className="flex items-center gap-2"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={actionButtonClass}
          aria-label="Start chat"
          disabled={chatDisabled}
          onClick={onStartChat}
        >
          <MessageSquare className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn(
            actionButtonClass,
            documentActive && "bg-accent text-primary hover:bg-accent/90 hover:text-primary",
          )}
          aria-label="Place document"
          aria-pressed={documentActive}
          onClick={onPlaceDocument}
        >
          <FileText className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={actionButtonClass}
          aria-label="Import"
          onClick={onOpenUpload}
        >
          <Import className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
