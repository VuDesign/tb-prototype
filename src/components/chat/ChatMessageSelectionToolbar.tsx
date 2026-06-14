import { useState } from "react";
import { createPortal } from "react-dom";
import { FileText, GitBranch, Highlighter } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { CHAT_HIGHLIGHT_COLORS, type ChatHighlightColor } from "@/lib/chat-highlights";
import type { MessageTextSelection } from "@/lib/chat-message-selection";
import { cn } from "@/lib/utils";

export type ChatMessageSelectionToolbarProps = {
  selection: MessageTextSelection;
  onHighlight: (color: ChatHighlightColor) => void;
  onBranch: () => void;
  onPromoteToDocument: () => void;
  onClose: () => void;
};

const toolbarButtonClass =
  "h-8 w-8 shrink-0 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground";

export function ChatMessageSelectionToolbar({
  selection,
  onHighlight,
  onBranch,
  onPromoteToDocument,
  onClose,
}: ChatMessageSelectionToolbarProps) {
  const [colorOpen, setColorOpen] = useState(false);

  const top = Math.max(8, selection.rect.top - 8);
  const left = selection.rect.left + selection.rect.width / 2;

  const handleHighlight = (color: ChatHighlightColor) => {
    onHighlight(color);
    setColorOpen(false);
    onClose();
  };

  return createPortal(
    <TooltipProvider delayDuration={300}>
      <div
        role="toolbar"
        aria-label="Selection actions"
        className="fixed z-[100] flex -translate-x-1/2 -translate-y-full items-center gap-0.5 rounded-md border bg-popover p-0.5 shadow-md"
        style={{ top, left }}
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {colorOpen ? (
          <div className="flex items-center gap-0.5 border-r border-border pr-0.5">
            {CHAT_HIGHLIGHT_COLORS.map((swatch) => (
              <Tooltip key={swatch.id}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      "h-7 w-7 shrink-0 rounded-md border border-border/60 transition-transform hover:scale-105",
                      swatch.className.split(" ")[0],
                    )}
                    aria-label={`Highlight ${swatch.label}`}
                    onClick={() => handleHighlight(swatch.id)}
                  />
                </TooltipTrigger>
                <TooltipContent side="top">{swatch.label}</TooltipContent>
              </Tooltip>
            ))}
          </div>
        ) : null}

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn(toolbarButtonClass, colorOpen && "bg-accent text-foreground")}
              aria-label="Highlight color"
              aria-expanded={colorOpen}
              onClick={() => setColorOpen((open) => !open)}
            >
              <Highlighter className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">Highlight</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={toolbarButtonClass}
              aria-label="Branch chat from selection"
              onClick={() => {
                onBranch();
                onClose();
              }}
            >
              <GitBranch className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">Branch chat</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={toolbarButtonClass}
              aria-label="Promote to document"
              onClick={() => {
                onPromoteToDocument();
                onClose();
              }}
            >
              <FileText className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top">Promote to document</TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>,
    document.body,
  );
}
