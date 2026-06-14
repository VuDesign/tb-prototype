import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Table } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const GRID_ROWS = 6;
const GRID_COLS = 6;
const DEFAULT_ROWS = 3;
const DEFAULT_COLS = 3;
const MANUAL_MIN = 1;
const MANUAL_MAX = 50;

function clampTableSize(value: number): number {
  return Math.min(MANUAL_MAX, Math.max(MANUAL_MIN, value));
}

function parseTableSizeInput(raw: string, fallback: number): number {
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return clampTableSize(parsed);
}

type DocumentInsertTablePickerProps = {
  onInsert: (rows: number, cols: number) => void;
  className?: string;
};

export function DocumentInsertTablePicker({ onInsert, className }: DocumentInsertTablePickerProps) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(DEFAULT_ROWS);
  const [cols, setCols] = useState(DEFAULT_COLS);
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

  const resetSize = () => {
    setRows(DEFAULT_ROWS);
    setCols(DEFAULT_COLS);
  };

  const handleInsert = () => {
    onInsert(rows, cols);
    setOpen(false);
  };

  const menu =
    open &&
    createPortal(
      <div
        ref={menuRef}
        role="dialog"
        aria-label="Insert table"
        style={{ top: menuPosition.top, left: menuPosition.left }}
        className="fixed z-[200] w-[15rem] rounded-md border border-border bg-white p-3 shadow-lg"
      >
        <p className="mb-2 text-center text-xs text-muted-foreground">
          {cols} × {rows} table
        </p>
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${GRID_COLS}, 1.125rem)` }}
        >
          {Array.from({ length: GRID_ROWS }, (_, rowIndex) =>
            Array.from({ length: GRID_COLS }, (_, colIndex) => {
              const row = rowIndex + 1;
              const col = colIndex + 1;
              const isActive = row <= rows && col <= cols;
              return (
                <button
                  key={`${row}-${col}`}
                  type="button"
                  aria-label={`${col} by ${row} table`}
                  className={cn(
                    "size-[1.125rem] rounded-[2px] border border-border/80 transition-colors",
                    isActive ? "border-primary/50 bg-primary/15" : "bg-muted/30 hover:bg-muted/60",
                  )}
                  onMouseEnter={() => {
                    setRows(row);
                    setCols(col);
                  }}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onInsert(row, col);
                    setOpen(false);
                  }}
                />
              );
            }),
          )}
        </div>
        <p className="mt-2 text-center text-[10px] text-muted-foreground">
          First row is the header
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label htmlFor="insert-table-rows" className="text-[10px] text-muted-foreground">
              Rows
            </Label>
            <Input
              id="insert-table-rows"
              type="number"
              min={MANUAL_MIN}
              max={MANUAL_MAX}
              value={rows}
              className="h-8 px-2 text-xs"
              onMouseDown={(event) => event.stopPropagation()}
              onChange={(event) => setRows(parseTableSizeInput(event.target.value, rows))}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="insert-table-cols" className="text-[10px] text-muted-foreground">
              Columns
            </Label>
            <Input
              id="insert-table-cols"
              type="number"
              min={MANUAL_MIN}
              max={MANUAL_MAX}
              value={cols}
              className="h-8 px-2 text-xs"
              onMouseDown={(event) => event.stopPropagation()}
              onChange={(event) => setCols(parseTableSizeInput(event.target.value, cols))}
            />
          </div>
        </div>
        <button
          type="button"
          className="mt-3 w-full rounded-md border border-border px-2 py-1 text-xs text-foreground transition-colors hover:bg-muted"
          onMouseDown={(event) => event.preventDefault()}
          onClick={handleInsert}
        >
          Insert {cols} × {rows}
        </button>
      </div>,
      document.body,
    );

  return (
    <div className={cn("relative shrink-0", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label="Insert table"
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Insert table"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          if (!open) {
            updateMenuPosition();
            resetSize();
          }
          setOpen((prev) => !prev);
        }}
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-[6px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
        )}
      >
        <Table className="size-4" aria-hidden />
      </button>
      {menu}
    </div>
  );
}
