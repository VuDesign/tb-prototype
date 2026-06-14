import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

import {
  addTableColumnRight,
  addTableRowBelowLast,
  applyTableColumnResize,
  applyTableRowColumnAction,
  getTableCellColumnIndex,
  getTableColumnWidthsForResize,
  getTableFromNode,
  getTableLastColumnAnchorCell,
  getTableLastRowAnchorCell,
  setTableColumnColor,
  type TableColumnColorId,
  type TableRowColumnAction,
} from "@/lib/document-table";

export type ColumnHover = {
  cell: HTMLTableCellElement;
  rect: DOMRect;
  colIndex: number;
  tableRect: DOMRect;
};

type RowHover = {
  cell: HTMLTableCellElement;
  rowRect: DOMRect;
};

export type TableAddRowTarget = {
  anchorCell: HTMLTableCellElement;
  lastRowRect: DOMRect;
  tableRect: DOMRect;
};

export type TableAddColumnTarget = {
  anchorCell: HTMLTableCellElement;
  lastColumnRect: DOMRect;
  tableRect: DOMRect;
};

type UseDocumentTableHoverControlsOptions = {
  editorRef: RefObject<HTMLDivElement | null>;
  scrollRootRef: RefObject<HTMLElement | null>;
  enabled: boolean;
  onTableChange: () => void;
};

function getTableCellFromEventTarget(target: EventTarget | null): HTMLTableCellElement | null {
  if (!(target instanceof Element)) return null;
  const cell = target.closest("th, td");
  return cell instanceof HTMLTableCellElement ? cell : null;
}

function rectsEqual(a: DOMRect, b: DOMRect): boolean {
  return (
    a.top === b.top &&
    a.left === b.left &&
    a.width === b.width &&
    a.height === b.height
  );
}

export function useDocumentTableHoverControls({
  editorRef,
  scrollRootRef,
  enabled,
  onTableChange,
}: UseDocumentTableHoverControlsOptions) {
  const [columnHover, setColumnHover] = useState<ColumnHover | null>(null);
  const [rowHover, setRowHover] = useState<RowHover | null>(null);
  const [tableAddRow, setTableAddRow] = useState<TableAddRowTarget | null>(null);
  const [tableAddColumn, setTableAddColumn] = useState<TableAddColumnTarget | null>(null);
  const [openMenu, setOpenMenu] = useState<"column" | "row" | null>(null);
  const onTableChangeRef = useRef(onTableChange);
  const openMenuRef = useRef(openMenu);
  const columnCellRef = useRef<HTMLTableCellElement | null>(null);
  const rowCellRef = useRef<HTMLTableCellElement | null>(null);
  const activeTableRef = useRef<HTMLTableElement | null>(null);
  const columnResizeRef = useRef<{ table: HTMLTableElement; colIndex: number; startX: number; originWidths: number[] } | null>(null);
  onTableChangeRef.current = onTableChange;
  openMenuRef.current = openMenu;

  const refreshRects = useCallback(() => {
    setColumnHover((current) => {
      if (!current?.cell.isConnected) return null;
      const table = getTableFromNode(current.cell);
      if (!table) return null;
      const rect = current.cell.getBoundingClientRect();
      const tableRect = table.getBoundingClientRect();
      if (rectsEqual(current.rect, rect) && rectsEqual(current.tableRect, tableRect)) return current;
      return {
        cell: current.cell,
        rect,
        colIndex: current.colIndex,
        tableRect,
      };
    });
    setRowHover((current) => {
      if (!current?.cell.isConnected) return null;
      const row = current.cell.parentElement;
      if (!(row instanceof HTMLTableRowElement)) return null;
      const rowRect = row.getBoundingClientRect();
      if (rectsEqual(current.rowRect, rowRect)) return current;
      return { cell: current.cell, rowRect };
    });
    setTableAddRow((current) => {
      if (!current?.anchorCell.isConnected) return null;
      const table = getTableFromNode(current.anchorCell);
      const lastRow = current.anchorCell.parentElement;
      if (!table || !(lastRow instanceof HTMLTableRowElement)) return null;
      const lastRowRect = lastRow.getBoundingClientRect();
      const tableRect = table.getBoundingClientRect();
      if (
        rectsEqual(current.lastRowRect, lastRowRect) &&
        rectsEqual(current.tableRect, tableRect)
      ) {
        return current;
      }
      return {
        anchorCell: current.anchorCell,
        lastRowRect,
        tableRect,
      };
    });
    setTableAddColumn((current) => {
      if (!current?.anchorCell.isConnected) return null;
      const table = getTableFromNode(current.anchorCell);
      if (!table) return null;
      const lastColumnRect = current.anchorCell.getBoundingClientRect();
      const tableRect = table.getBoundingClientRect();
      if (
        rectsEqual(current.lastColumnRect, lastColumnRect) &&
        rectsEqual(current.tableRect, tableRect)
      ) {
        return current;
      }
      return {
        anchorCell: current.anchorCell,
        lastColumnRect,
        tableRect,
      };
    });
  }, []);

  const clearColumnRowHover = useCallback(() => {
    columnCellRef.current = null;
    rowCellRef.current = null;
    setColumnHover(null);
    setRowHover(null);
    if (openMenuRef.current) setOpenMenu(null);
  }, []);

  const clearHover = useCallback(() => {
    clearColumnRowHover();
    activeTableRef.current = null;
    setTableAddRow(null);
    setTableAddColumn(null);
  }, [clearColumnRowHover]);

  const updateTableAddTargets = useCallback((table: HTMLTableElement) => {
    const rowAnchorCell = getTableLastRowAnchorCell(table);
    const columnAnchorCell = getTableLastColumnAnchorCell(table);
    const lastRow = rowAnchorCell?.parentElement;
    const tableRect = table.getBoundingClientRect();

    if (
      !rowAnchorCell ||
      !columnAnchorCell ||
      !(lastRow instanceof HTMLTableRowElement)
    ) {
      activeTableRef.current = null;
      setTableAddRow(null);
      setTableAddColumn(null);
      return;
    }

    activeTableRef.current = table;
    const lastRowRect = lastRow.getBoundingClientRect();
    const lastColumnRect = columnAnchorCell.getBoundingClientRect();

    setTableAddRow((current) => {
      if (
        current?.anchorCell === rowAnchorCell &&
        rectsEqual(current.lastRowRect, lastRowRect) &&
        rectsEqual(current.tableRect, tableRect)
      ) {
        return current;
      }
      return { anchorCell: rowAnchorCell, lastRowRect, tableRect };
    });

    setTableAddColumn((current) => {
      if (
        current?.anchorCell === columnAnchorCell &&
        rectsEqual(current.lastColumnRect, lastColumnRect) &&
        rectsEqual(current.tableRect, tableRect)
      ) {
        return current;
      }
      return { anchorCell: columnAnchorCell, lastColumnRect, tableRect };
    });
  }, []);

  const handleAction = useCallback(
    (action: TableRowColumnAction, cell: HTMLTableCellElement) => {
      if (applyTableRowColumnAction(action, cell)) {
        onTableChangeRef.current();
        setOpenMenu(null);
        requestAnimationFrame(refreshRects);
      }
    },
    [refreshRects],
  );

  const handleColumnColorChange = useCallback(
    (colorId: TableColumnColorId, cell: HTMLTableCellElement) => {
      if (setTableColumnColor(cell, colorId)) {
        onTableChangeRef.current();
        requestAnimationFrame(refreshRects);
      }
    },
    [refreshRects],
  );

  const handleAddRowBelow = useCallback(() => {
    const table = activeTableRef.current;
    if (!table || !addTableRowBelowLast(table)) return;
    onTableChangeRef.current();
    requestAnimationFrame(() => {
      updateTableAddTargets(table);
      refreshRects();
    });
  }, [refreshRects, updateTableAddTargets]);

  const handleAddColumnRight = useCallback(() => {
    const table = activeTableRef.current;
    if (!table || !addTableColumnRight(table)) return;
    onTableChangeRef.current();
    requestAnimationFrame(() => {
      updateTableAddTargets(table);
      refreshRects();
    });
  }, [refreshRects, updateTableAddTargets]);

  const handleColumnResizePointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      const columnCell = columnCellRef.current;
      const table = columnCell ? getTableFromNode(columnCell) : null;
      if (!table || !columnCell) return;

      event.preventDefault();
      event.stopPropagation();

      const target = event.currentTarget;
      target.setPointerCapture(event.pointerId);

      const colIndex = getTableCellColumnIndex(columnCell);
      columnResizeRef.current = {
        table,
        colIndex,
        startX: event.clientX,
        originWidths: getTableColumnWidthsForResize(table),
      };

      const handlePointerMove = (moveEvent: PointerEvent) => {
        const state = columnResizeRef.current;
        if (!state || moveEvent.pointerId !== event.pointerId) return;

        applyTableColumnResize(
          state.table,
          state.colIndex,
          state.originWidths,
          moveEvent.clientX - state.startX,
        );
        refreshRects();
      };

      const finish = (endEvent: PointerEvent) => {
        const state = columnResizeRef.current;
        try {
          target.releasePointerCapture(endEvent.pointerId);
        } catch {
          // Already released.
        }

        target.removeEventListener("pointermove", handlePointerMove);
        target.removeEventListener("pointerup", finish);
        target.removeEventListener("pointercancel", finish);

        if (state) onTableChangeRef.current();
        columnResizeRef.current = null;
      };

      target.addEventListener("pointermove", handlePointerMove);
      target.addEventListener("pointerup", finish);
      target.addEventListener("pointercancel", finish);
    },
    [refreshRects],
  );

  useEffect(() => {
    if (!enabled) {
      clearHover();
      return;
    }

    const editor = editorRef.current;
    if (!editor) return;

    const handleMouseOver = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-doc-table-control]")) return;

      const cell = getTableCellFromEventTarget(target);
      if (!cell || !editor.contains(cell)) {
        if (columnCellRef.current || rowCellRef.current) clearColumnRowHover();
        if (activeTableRef.current) {
          activeTableRef.current = null;
          setTableAddRow(null);
          setTableAddColumn(null);
        }
        return;
      }

      const table = getTableFromNode(cell);
      if (!table) {
        clearHover();
        return;
      }

      if (activeTableRef.current !== table) {
        updateTableAddTargets(table);
      }

      if (cell.tagName === "TH") {
        if (columnCellRef.current !== cell) {
          columnCellRef.current = cell;
          setColumnHover({
            cell,
            rect: cell.getBoundingClientRect(),
            colIndex: getTableCellColumnIndex(cell),
            tableRect: table.getBoundingClientRect(),
          });
        }
      } else if (columnCellRef.current) {
        columnCellRef.current = null;
        setColumnHover(null);
        if (openMenuRef.current === "column") setOpenMenu(null);
      }

      const row = cell.parentElement;
      if (row instanceof HTMLTableRowElement) {
        if (rowCellRef.current !== cell) {
          rowCellRef.current = cell;
          setRowHover({ cell, rowRect: row.getBoundingClientRect() });
        }
      } else if (rowCellRef.current) {
        rowCellRef.current = null;
        setRowHover(null);
        if (openMenuRef.current === "row") setOpenMenu(null);
      }
    };

    const handleMouseLeave = (event: MouseEvent) => {
      const related = event.relatedTarget;
      if (related instanceof Element && related.closest("[data-doc-table-control]")) return;

      const stillInsideTable =
        related instanceof Element &&
        editor.contains(related) &&
        getTableCellFromEventTarget(related) !== null;

      if (!stillInsideTable) clearHover();
    };

    editor.addEventListener("mouseover", handleMouseOver);
    editor.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      editor.removeEventListener("mouseover", handleMouseOver);
      editor.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [clearColumnRowHover, clearHover, editorRef, enabled, updateTableAddTargets]);

  useEffect(() => {
    if (!columnHover && !rowHover && !tableAddRow && !tableAddColumn) return;

    const scrollRoot = scrollRootRef.current;
    window.addEventListener("resize", refreshRects);
    scrollRoot?.addEventListener("scroll", refreshRects, { passive: true });

    return () => {
      window.removeEventListener("resize", refreshRects);
      scrollRoot?.removeEventListener("scroll", refreshRects);
    };
  }, [columnHover, rowHover, tableAddRow, tableAddColumn, refreshRects, scrollRootRef]);

  useEffect(() => {
    if (!openMenu) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-doc-table-control]")) return;
      setOpenMenu(null);
    };
    document.addEventListener("pointerdown", handlePointerDown, true);
    return () => document.removeEventListener("pointerdown", handlePointerDown, true);
  }, [openMenu]);

  return {
    columnHover,
    rowHover,
    tableAddRow,
    tableAddColumn,
    openMenu,
    setOpenMenu,
    handleAction,
    handleColumnColorChange,
    handleAddRowBelow,
    handleAddColumnRight,
    handleColumnResizePointerDown,
    clearHover,
  };
}
