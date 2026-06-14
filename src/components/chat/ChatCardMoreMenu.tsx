import { useEffect, useRef, useState } from "react";
import { MoreHorizontal, Pencil, Star, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ChatCardMoreMenuProps = {
  onRename?: () => void;
  onDelete?: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
};

export function ChatCardMoreMenu({
  onRename,
  onDelete,
  isFavorite,
  onToggleFavorite,
}: ChatCardMoreMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: globalThis.PointerEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    // Capture phase so clicks on the card (e.g. header drag) still close the menu.
    window.addEventListener("pointerdown", handlePointerDown, true);
    return () => window.removeEventListener("pointerdown", handlePointerDown, true);
  }, [open]);

  return (
    <div ref={rootRef} className="relative shrink-0">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7 shrink-0"
        aria-label="Chat options"
        aria-expanded={open}
        aria-haspopup="menu"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
      >
        <MoreHorizontal className="h-4 w-4" />
      </Button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-0.5 min-w-[9.5rem] rounded-md border bg-popover p-1 shadow-md"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {onRename ? (
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs hover:bg-accent hover:text-accent-foreground"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                onRename();
              }}
            >
              <Pencil className="h-3.5 w-3.5 shrink-0" />
              Rename
            </button>
          ) : null}
          {onToggleFavorite ? (
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs hover:bg-accent hover:text-accent-foreground"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                onToggleFavorite();
              }}
            >
              <Star
                className={cn(
                  "h-3.5 w-3.5 shrink-0",
                  isFavorite ? "fill-amber-400 text-amber-400" : undefined,
                )}
              />
              {isFavorite ? "Remove favorite" : "Add to Favorite"}
            </button>
          ) : null}
          {onDelete ? (
            <button
              type="button"
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs text-destructive hover:bg-destructive/10"
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
                onDelete();
              }}
            >
              <Trash2 className="h-3.5 w-3.5 shrink-0" />
              Delete
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
