import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Trash2 } from "lucide-react";

type DocumentTableRowMenuProps = {
  open: boolean;
  anchorRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onDeleteRow: () => void;
};

export function DocumentTableRowMenu({
  open,
  anchorRef,
  onClose,
  onDeleteRow,
}: DocumentTableRowMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  useLayoutEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const anchor = anchorRef.current;
      const menu = menuRef.current;
      if (!anchor || !menu) return;

      const rect = anchor.getBoundingClientRect();
      const menuHeight = menu.offsetHeight || 40;
      let top = rect.top + rect.height / 2 - menuHeight / 2;
      top = Math.min(Math.max(8, top), window.innerHeight - menuHeight - 8);

      setPosition({
        top,
        left: rect.right + 4,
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
      aria-label="Row options"
      data-doc-table-control
      className="fixed z-[210] min-w-[10.5rem] rounded-md border border-border bg-white py-1 shadow-lg"
      style={{ top: position.top, left: Math.max(8, position.left) }}
    >
      <button
        type="button"
        role="menuitem"
        data-doc-table-control
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-destructive transition-colors hover:bg-destructive/10"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          onDeleteRow();
          onClose();
        }}
      >
        <Trash2 className="size-4 shrink-0 opacity-70" aria-hidden />
        Remove row
      </button>
    </div>,
    document.body,
  );
}
