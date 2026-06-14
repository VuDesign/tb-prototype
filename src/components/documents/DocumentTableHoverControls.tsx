import { useRef } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal, Plus } from "lucide-react";

import { DocumentTableColumnMenu } from "@/components/documents/DocumentTableColumnMenu";
import { DocumentTableRowMenu } from "@/components/documents/DocumentTableRowMenu";
import type {
  ColumnHover,
  TableAddColumnTarget,
  TableAddRowTarget,
} from "@/hooks/use-document-table-hover-controls";
import type { TableColumnColorId, TableRowColumnAction } from "@/lib/document-table";
import { cn } from "@/lib/utils";

const ADD_CONTROL_BUTTON_SIZE = 24;

type RowHoverTarget = {
  cell: HTMLTableCellElement;
  rowRect: DOMRect;
};

type DocumentTableHoverControlsProps = {
  columnHover: ColumnHover | null;
  rowHover: RowHoverTarget | null;
  tableAddRow: TableAddRowTarget | null;
  tableAddColumn: TableAddColumnTarget | null;
  openMenu: "column" | "row" | null;
  onOpenMenuChange: (menu: "column" | "row" | null) => void;
  onAction: (action: TableRowColumnAction, cell: HTMLTableCellElement) => void;
  onColumnColorChange: (colorId: TableColumnColorId, cell: HTMLTableCellElement) => void;
  onAddRowBelow: () => void;
  onAddColumnRight: () => void;
  onColumnResizePointerDown: (event: React.PointerEvent<HTMLButtonElement>) => void;
};

function AddControlButton({
  label,
  title,
  style,
  onClick,
}: {
  label: string;
  title: string;
  style: { top: number; left: number };
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title}
      data-doc-table-control
      className="pointer-events-auto fixed z-[210] flex size-6 items-center justify-center rounded-full border border-border/80 bg-white text-muted-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-foreground"
      style={style}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      <Plus className="size-3.5" aria-hidden />
    </button>
  );
}

function AddRowButton({
  target,
  onAddRowBelow,
}: {
  target: TableAddRowTarget;
  onAddRowBelow: () => void;
}) {
  return (
    <AddControlButton
      label="Add row below"
      title="Add row"
      style={{
        top: target.lastRowRect.bottom - ADD_CONTROL_BUTTON_SIZE / 2,
        left: target.tableRect.left + target.tableRect.width / 2 - ADD_CONTROL_BUTTON_SIZE / 2,
      }}
      onClick={onAddRowBelow}
    />
  );
}

function AddColumnButton({
  target,
  onAddColumnRight,
}: {
  target: TableAddColumnTarget;
  onAddColumnRight: () => void;
}) {
  return (
    <AddControlButton
      label="Add column right"
      title="Add column"
      style={{
        top: target.tableRect.top + target.tableRect.height / 2 - ADD_CONTROL_BUTTON_SIZE / 2,
        left: target.lastColumnRect.right - ADD_CONTROL_BUTTON_SIZE / 2,
      }}
      onClick={onAddColumnRight}
    />
  );
}

function ControlGrip({
  label,
  icon: Icon,
  open,
  onToggle,
}: {
  label: string;
  icon: typeof MoreHorizontal;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={open}
      aria-haspopup="menu"
      title={label}
      data-doc-table-control
      className={cn(
        "pointer-events-auto flex size-6 items-center justify-center rounded-md border border-border/80 bg-white text-muted-foreground shadow-sm transition-colors hover:bg-muted hover:text-foreground",
        open && "border-primary/40 bg-primary/5 text-foreground",
      )}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onToggle}
    >
      <Icon className="size-3.5" aria-hidden />
    </button>
  );
}

function ColumnResizeHandle({
  columnHover,
  onPointerDown,
}: {
  columnHover: ColumnHover;
  onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      aria-label="Resize column"
      title="Resize column"
      data-doc-table-control
      data-doc-table-resize
      className="pointer-events-auto fixed z-[210] w-2 -translate-x-1/2 cursor-col-resize rounded-sm border-0 bg-transparent p-0 transition-colors hover:bg-primary/35 active:bg-primary/50"
      style={{
        top: columnHover.tableRect.top,
        left: columnHover.rect.right,
        height: columnHover.tableRect.height,
      }}
      onMouseDown={(event) => event.preventDefault()}
      onPointerDown={onPointerDown}
    />
  );
}

function ColumnControls({
  columnHover,
  openMenu,
  onOpenMenuChange,
  onAction,
  onColumnColorChange,
  onColumnResizePointerDown,
}: {
  columnHover: ColumnHover;
  openMenu: "column" | "row" | null;
  onOpenMenuChange: (menu: "column" | "row" | null) => void;
  onAction: (action: TableRowColumnAction, cell: HTMLTableCellElement) => void;
  onColumnColorChange: (colorId: TableColumnColorId, cell: HTMLTableCellElement) => void;
  onColumnResizePointerDown: (event: React.PointerEvent<HTMLButtonElement>) => void;
}) {
  const anchorRef = useRef<HTMLDivElement>(null);

  return (
    <>
      <div
        className="pointer-events-none fixed bg-primary/8 ring-1 ring-primary/25"
        style={{
          top: columnHover.rect.top,
          left: columnHover.rect.left,
          width: columnHover.rect.width,
          height: columnHover.rect.height,
        }}
      />
      <div
        ref={anchorRef}
        className="pointer-events-auto fixed"
        style={{
          top: columnHover.rect.top - 10,
          left: columnHover.rect.left + columnHover.rect.width / 2 - 12,
        }}
        data-doc-table-control
      >
        <ControlGrip
          label="Column options"
          icon={MoreHorizontal}
          open={openMenu === "column"}
          onToggle={() => onOpenMenuChange(openMenu === "column" ? null : "column")}
        />
        <DocumentTableColumnMenu
          open={openMenu === "column"}
          anchorRef={anchorRef}
          columnCell={columnHover.cell}
          onClose={() => onOpenMenuChange(null)}
          onDeleteColumn={() => onAction("deleteColumn", columnHover.cell)}
          onColorChange={(colorId) => onColumnColorChange(colorId, columnHover.cell)}
        />
      </div>
      <ColumnResizeHandle
        columnHover={columnHover}
        onPointerDown={onColumnResizePointerDown}
      />
    </>
  );
}

function RowControls({
  rowHover,
  openMenu,
  onOpenMenuChange,
  onAction,
}: {
  rowHover: RowHoverTarget;
  openMenu: "column" | "row" | null;
  onOpenMenuChange: (menu: "column" | "row" | null) => void;
  onAction: (action: TableRowColumnAction, cell: HTMLTableCellElement) => void;
}) {
  const anchorRef = useRef<HTMLDivElement>(null);

  return (
    <>
      <div
        className="pointer-events-none fixed border-l-2 border-primary/50 bg-primary/5"
        style={{
          top: rowHover.rowRect.top,
          left: rowHover.rowRect.left,
          width: rowHover.rowRect.width,
          height: rowHover.rowRect.height,
        }}
      />
      <div
        ref={anchorRef}
        className="pointer-events-auto fixed"
        style={{
          top: rowHover.rowRect.top + rowHover.rowRect.height / 2 - ADD_CONTROL_BUTTON_SIZE / 2,
          left: rowHover.rowRect.left - ADD_CONTROL_BUTTON_SIZE / 2,
        }}
        data-doc-table-control
      >
        <ControlGrip
          label="Row options"
          icon={MoreHorizontal}
          open={openMenu === "row"}
          onToggle={() => onOpenMenuChange(openMenu === "row" ? null : "row")}
        />
        <DocumentTableRowMenu
          open={openMenu === "row"}
          anchorRef={anchorRef}
          onClose={() => onOpenMenuChange(null)}
          onDeleteRow={() => onAction("deleteRow", rowHover.cell)}
        />
      </div>
    </>
  );
}

export function DocumentTableHoverControls({
  columnHover,
  rowHover,
  tableAddRow,
  tableAddColumn,
  openMenu,
  onOpenMenuChange,
  onAction,
  onColumnColorChange,
  onAddRowBelow,
  onAddColumnRight,
  onColumnResizePointerDown,
}: DocumentTableHoverControlsProps) {
  if (!columnHover && !rowHover && !tableAddRow && !tableAddColumn) return null;

  return createPortal(
    <>
      {tableAddRow ? (
        <AddRowButton target={tableAddRow} onAddRowBelow={onAddRowBelow} />
      ) : null}
      {tableAddColumn ? (
        <AddColumnButton target={tableAddColumn} onAddColumnRight={onAddColumnRight} />
      ) : null}
      {columnHover ? (
        <ColumnControls
          columnHover={columnHover}
          openMenu={openMenu}
          onOpenMenuChange={onOpenMenuChange}
          onAction={onAction}
          onColumnColorChange={onColumnColorChange}
          onColumnResizePointerDown={onColumnResizePointerDown}
        />
      ) : null}
      {rowHover ? (
        <RowControls
          rowHover={rowHover}
          openMenu={openMenu}
          onOpenMenuChange={onOpenMenuChange}
          onAction={onAction}
        />
      ) : null}
    </>,
    document.body,
  );
}
