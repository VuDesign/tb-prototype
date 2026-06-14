import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

const MENU_MIN_WIDTH = 120;

type CanvasSidebarMenuProps = {
  onDelete: () => void;
};

export function CanvasSidebarMenu({ onDelete }: CanvasSidebarMenuProps) {
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) {
      setMenuPosition(null);
      return;
    }

    const updatePosition = () => {
      const trigger = triggerRef.current;
      const menu = menuRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      const menuHeight = menu?.offsetHeight ?? 36;
      const menuWidth = menu?.offsetWidth ?? MENU_MIN_WIDTH;
      const gap = 4;

      let top = rect.bottom + gap;
      if (top + menuHeight > window.innerHeight - 8) {
        top = rect.top - menuHeight - gap;
      }

      const left = Math.min(
        Math.max(8, rect.right - menuWidth),
        window.innerWidth - menuWidth - 8,
      );

      setMenuPosition({ top, left });
    };

    updatePosition();
    const frame = requestAnimationFrame(updatePosition);
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: globalThis.PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    window.addEventListener("pointerdown", handlePointerDown);
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  return (
    <div ref={triggerRef} className="relative shrink-0">
      <button
        type="button"
        aria-label="Canvas options"
        aria-expanded={open}
        aria-haspopup="menu"
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-sidebar-foreground/70 outline-none ring-sidebar-ring",
          "hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2",
          "opacity-0 transition-opacity group-hover/canvas-row:opacity-100 group-focus-within/canvas-row:opacity-100",
          open && "opacity-100",
        )}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen((prev) => !prev);
        }}
      >
        <MoreHorizontal className="size-3.5" />
      </button>
      {open
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              className={cn(
                "fixed z-[200] min-w-[7.5rem] rounded-md border bg-popover p-1 shadow-md",
                !menuPosition && "invisible",
              )}
              style={
                menuPosition
                  ? { top: menuPosition.top, left: menuPosition.left }
                  : { top: 0, left: 0 }
              }
              onPointerDown={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs text-destructive hover:bg-destructive/10"
                onClick={(event) => {
                  event.stopPropagation();
                  setOpen(false);
                  onDelete();
                }}
              >
                <Trash2 className="size-3.5 shrink-0" />
                Delete
              </button>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
