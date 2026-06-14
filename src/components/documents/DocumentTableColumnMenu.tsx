import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Ban, Trash2 } from "lucide-react";

import {
  getTableColumnColorId,
  TABLE_COLUMN_COLOR_OPTIONS,
  type TableColumnColorId,
} from "@/lib/document-table";
import { cn } from "@/lib/utils";

type DocumentTableColumnMenuProps = {
  open: boolean;
  anchorRef: RefObject<HTMLDivElement | null>;
  columnCell: HTMLTableCellElement;
  onClose: () => void;
  onDeleteColumn: () => void;
  onColorChange: (colorId: TableColumnColorId) => void;
};

export function DocumentTableColumnMenu({
  open,
  anchorRef,
  columnCell,
  onClose,
  onDeleteColumn,
  onColorChange,
}: DocumentTableColumnMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const activeColorId = getTableColumnColorId(columnCell);

  useLayoutEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const anchor = anchorRef.current;
      const menu = menuRef.current;
      if (!anchor || !menu) return;

      const rect = anchor.getBoundingClientRect();
      const menuWidth = menu.offsetWidth || 200;
      setPosition({
        top: rect.bottom + 4,
        left: rect.left + rect.width / 2 - menuWidth / 2,
      });
    };

    updatePosition();
    const frame = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(frame);
  }, [anchorRef, open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open]);

  if (!open) return null;

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label="Column options"
      data-doc-table-control
      className="fixed z-[210] w-[12.5rem] rounded-md border border-border bg-white py-2 shadow-lg"
      style={{ top: position.top, left: Math.max(8, position.left) }}
    >
      <p className="px-3 pb-1.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        Column color
      </p>
      <div className="grid grid-cols-5 gap-1.5 px-3 pb-2">
        {TABLE_COLUMN_COLOR_OPTIONS.map((option) => {
          const isActive = activeColorId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="menuitemradio"
              aria-checked={isActive}
              aria-label={option.label}
              title={option.label}
              data-doc-table-control
              className={cn(
                "flex size-7 items-center justify-center rounded-md border transition-colors",
                isActive
                  ? "border-primary ring-2 ring-primary/30"
                  : "border-border/70 hover:border-border",
              )}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onColorChange(option.id)}
            >
              {option.id === "default" ? (
                <Ban className="size-3.5 text-muted-foreground" aria-hidden />
              ) : (
                <span
                  className="size-4 rounded-full border border-black/5"
                  style={{ backgroundColor: option.value ?? undefined }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="my-1 border-t border-border" />

      <button
        type="button"
        role="menuitem"
        data-doc-table-control
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-destructive transition-colors hover:bg-destructive/10"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          onDeleteColumn();
          onClose();
        }}
      >
        <Trash2 className="size-4 shrink-0 opacity-70" aria-hidden />
        Remove column
      </button>
    </div>,
    document.body,
  );
}
