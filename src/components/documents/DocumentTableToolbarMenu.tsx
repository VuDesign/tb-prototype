import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Rows2 } from "lucide-react";

import { DOCUMENT_TABLE_MENU_ITEMS } from "@/components/documents/DocumentTableCellMenu";
import type { TableRowColumnAction } from "@/lib/document-table";
import { cn } from "@/lib/utils";

type DocumentTableToolbarMenuProps = {
  onAction: (action: TableRowColumnAction) => void;
  className?: string;
};

export function DocumentTableToolbarMenu({
  onAction,
  className,
}: DocumentTableToolbarMenuProps) {
  const [open, setOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updateMenuPosition = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setMenuPosition({ top: rect.bottom + 4, left: rect.left });
  };

  useEffect(() => {
    if (!open) return;
    updateMenuPosition();
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    window.addEventListener("resize", updateMenuPosition);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open]);

  const menu =
    open &&
    createPortal(
      <div
        ref={menuRef}
        role="menu"
        aria-label="Table row and column options"
        style={{ top: menuPosition.top, left: menuPosition.left }}
        className="fixed z-[200] min-w-[11rem] rounded-md border border-border bg-white py-1 shadow-lg"
      >
        {DOCUMENT_TABLE_MENU_ITEMS.map(({ action, label, icon: Icon, destructive }) => (
          <button
            key={action}
            type="button"
            role="menuitem"
            className={cn(
              "flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted",
              destructive && "text-destructive hover:bg-destructive/10",
            )}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onAction(action);
              setOpen(false);
            }}
          >
            <Icon className="size-4 shrink-0 opacity-70" aria-hidden />
            {label}
          </button>
        ))}
      </div>,
      document.body,
    );

  return (
    <div className={cn("relative shrink-0", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Table rows and columns"
        aria-expanded={open}
        aria-haspopup="menu"
        title="Table rows and columns"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (!open) updateMenuPosition();
          setOpen((prev) => !prev);
        }}
        className="flex h-8 items-center gap-0.5 rounded-[6px] bg-muted pl-2 pr-1 text-foreground transition-colors hover:bg-muted/80"
      >
        <Rows2 className="size-4 shrink-0" aria-hidden />
        <ChevronDown className="size-3 shrink-0 opacity-70" aria-hidden />
      </button>
      {menu}
    </div>
  );
}
