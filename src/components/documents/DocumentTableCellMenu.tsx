import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowDownToLine,
  ArrowLeftToLine,
  ArrowRightToLine,
  ArrowUpToLine,
  Columns2,
  Rows2,
} from "lucide-react";

import type { TableRowColumnAction } from "@/lib/document-table";
import { cn } from "@/lib/utils";

type DocumentTableCellMenuProps = {
  open: boolean;
  position: { top: number; left: number } | null;
  onAction: (action: TableRowColumnAction) => void;
  onClose: () => void;
};

export const DOCUMENT_TABLE_MENU_ITEMS: {
  action: TableRowColumnAction;
  label: string;
  icon: typeof Rows2;
  destructive?: boolean;
}[] = [
  { action: "addRowAbove", label: "Insert row above", icon: ArrowUpToLine },
  { action: "addRowBelow", label: "Insert row below", icon: ArrowDownToLine },
  { action: "addColumnLeft", label: "Insert column left", icon: ArrowLeftToLine },
  { action: "addColumnRight", label: "Insert column right", icon: ArrowRightToLine },
  { action: "deleteRow", label: "Delete row", icon: Rows2, destructive: true },
  { action: "deleteColumn", label: "Delete column", icon: Columns2, destructive: true },
];

export function DocumentTableCellMenu({
  open,
  position,
  onAction,
  onClose,
}: DocumentTableCellMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [adjustedPosition, setAdjustedPosition] = useState(position);

  useLayoutEffect(() => {
    if (!open || !position) {
      setAdjustedPosition(null);
      return;
    }

    const updatePosition = () => {
      const menu = menuRef.current;
      const menuHeight = menu?.offsetHeight ?? 220;
      const menuWidth = menu?.offsetWidth ?? 180;

      let top = position.top;
      if (top + menuHeight > window.innerHeight - 8) {
        top = Math.max(8, position.top - menuHeight);
      }

      const left = Math.min(
        Math.max(8, position.left),
        window.innerWidth - menuWidth - 8,
      );

      setAdjustedPosition({ top, left });
    };

    updatePosition();
    const frame = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(frame);
  }, [open, position]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (menuRef.current?.contains(target)) return;
      onClose();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, open]);

  if (!open || !adjustedPosition) return null;

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label="Table options"
      className="fixed z-[200] min-w-[11rem] rounded-md border border-border bg-white py-1 shadow-lg"
      style={{ top: adjustedPosition.top, left: adjustedPosition.left }}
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
            onClose();
          }}
        >
          <Icon className="size-4 shrink-0 opacity-70" aria-hidden />
          {label}
        </button>
      ))}
    </div>,
    document.body,
  );
}
