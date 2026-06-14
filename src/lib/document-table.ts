const DOC_TABLE_SELECTOR = "table";

export type TableDimensions = {
  rows: number;
  cols: number;
};

function createCellElement(tag: "th" | "td"): HTMLTableCellElement {
  const cell = document.createElement(tag);
  const paragraph = document.createElement("p");
  paragraph.appendChild(document.createElement("br"));
  cell.appendChild(paragraph);
  return cell;
}

function createEmptyParagraph(): HTMLParagraphElement {
  const paragraph = document.createElement("p");
  paragraph.appendChild(document.createElement("br"));
  return paragraph;
}

export function tagDocumentTable(table: HTMLTableElement): void {
  table.dataset.docTable = "true";
}

function migrateLegacyTableColumnColors(table: HTMLTableElement): void {
  table.querySelectorAll<HTMLTableCellElement>("th, td").forEach((cell) => {
    const inlineColor = cell.style.backgroundColor.trim().toLowerCase();
    const colorId = TABLE_COLUMN_COLOR_ALIASES[inlineColor];
    if (!colorId) return;

    const option = TABLE_COLUMN_COLOR_OPTIONS.find((entry) => entry.id === colorId);
    if (!option?.value) return;

    cell.style.backgroundColor = option.value;
    cell.dataset.docColumnColor = colorId;
  });
}

export function ensureDocumentTables(root: HTMLElement): void {
  root.querySelectorAll<HTMLTableElement>("table").forEach((table) => {
    tagDocumentTable(table);
    migrateLegacyTableColumnColors(table);
  });
}

export function createTableElement({ rows, cols }: TableDimensions): HTMLTableElement {
  const table = document.createElement("table");
  tagDocumentTable(table);

  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  for (let col = 0; col < cols; col += 1) {
    headerRow.appendChild(createCellElement("th"));
  }
  thead.appendChild(headerRow);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  for (let row = 1; row < rows; row += 1) {
    const bodyRow = document.createElement("tr");
    for (let col = 0; col < cols; col += 1) {
      bodyRow.appendChild(createCellElement("td"));
    }
    tbody.appendChild(bodyRow);
  }
  table.appendChild(tbody);

  return table;
}

export function getTableFromNode(node: Node | null): HTMLTableElement | null {
  if (!node) return null;
  const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as HTMLElement);
  const table = element?.closest(DOC_TABLE_SELECTOR);
  return table instanceof HTMLTableElement ? table : null;
}

export function getTableCellFromSelection(): HTMLTableCellElement | null {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return null;

  let node: Node | null = selection.getRangeAt(0).commonAncestorContainer;
  if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;

  while (node && node instanceof HTMLElement) {
    if (node.tagName === "TH" || node.tagName === "TD") {
      return node as HTMLTableCellElement;
    }
    node = node.parentElement;
  }

  return null;
}

export function selectionIsInsideTable(): boolean {
  return getTableCellFromSelection() !== null;
}

export function getTableCellsInOrder(table: HTMLTableElement): HTMLTableCellElement[] {
  return Array.from(table.querySelectorAll<HTMLTableCellElement>("th, td"));
}

export function focusTableCell(cell: HTMLTableCellElement, atEnd = false): void {
  const selection = window.getSelection();
  if (!selection) return;

  const paragraph = cell.querySelector("p") ?? cell;
  const range = document.createRange();
  range.selectNodeContents(paragraph);
  range.collapse(!atEnd);
  selection.removeAllRanges();
  selection.addRange(range);
}

export function insertTableAtSelection(rows: number, cols: number): HTMLTableCellElement | null {
  const selection = window.getSelection();
  if (!selection?.rangeCount) return null;

  const range = selection.getRangeAt(0);
  const table = createTableElement({ rows, cols });
  const trailingParagraph = createEmptyParagraph();

  range.deleteContents();
  const fragment = document.createDocumentFragment();
  fragment.appendChild(table);
  fragment.appendChild(trailingParagraph);
  range.insertNode(fragment);

  const firstCell = table.querySelector<HTMLTableCellElement>("th, td");
  if (firstCell) focusTableCell(firstCell);
  return firstCell;
}

export function navigateTableCell(direction: "next" | "previous"): boolean {
  const cell = getTableCellFromSelection();
  if (!cell) return false;

  const table = getTableFromNode(cell);
  if (!table) return false;

  const cells = getTableCellsInOrder(table);
  const index = cells.indexOf(cell);
  if (index === -1) return false;

  if (direction === "next") {
    if (index < cells.length - 1) {
      focusTableCell(cells[index + 1]);
      return true;
    }

    const after = table.nextElementSibling;
    if (after instanceof HTMLElement) {
      const selection = window.getSelection();
      if (!selection) return true;
      const range = document.createRange();
      range.selectNodeContents(after);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      return true;
    }

    const paragraph = createEmptyParagraph();
    table.parentNode?.insertBefore(paragraph, table.nextSibling);
    focusTableCell(cells[cells.length - 1]);
    const selection = window.getSelection();
    if (selection) {
      const range = document.createRange();
      range.selectNodeContents(paragraph);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    return true;
  }

  if (index > 0) {
    focusTableCell(cells[index - 1]);
    return true;
  }

  return true;
}

function getCellColumnIndex(cell: HTMLTableCellElement): number {
  const row = cell.parentElement;
  if (!row) return 0;
  return Array.from(row.children).indexOf(cell);
}

export type TableColumnColorId =
  | "default"
  | "sky"
  | "violet"
  | "amber"
  | "emerald"
  | "rose"
  | "teal"
  | "fuchsia"
  | "orange";

export type TableColumnColorOption = {
  id: TableColumnColorId;
  label: string;
  value: string | null;
};

export const TABLE_COLUMN_COLOR_OPTIONS: TableColumnColorOption[] = [
  { id: "default", label: "Default", value: null },
  { id: "sky", label: "Sky", value: "#f0f9ff" },
  { id: "violet", label: "Violet", value: "#f5f3ff" },
  { id: "amber", label: "Amber", value: "#fffbeb" },
  { id: "emerald", label: "Emerald", value: "#ecfdf5" },
  { id: "rose", label: "Rose", value: "#fff1f2" },
  { id: "teal", label: "Teal", value: "#f0fdfa" },
  { id: "fuchsia", label: "Fuchsia", value: "#fdf4ff" },
  { id: "orange", label: "Orange", value: "#fff7ed" },
];

const TABLE_COLUMN_COLOR_ALIASES: Record<string, TableColumnColorId> = {
  "#e0f2fe": "sky",
  "#ede9fe": "violet",
  "#fef3c7": "amber",
  "#d1fae5": "emerald",
  "#ffe4e6": "rose",
  "#ccfbf1": "teal",
  "#fae8ff": "fuchsia",
  "#ffedd5": "orange",
};

export type TableRowColumnAction =
  | "addRowAbove"
  | "addRowBelow"
  | "addColumnLeft"
  | "addColumnRight"
  | "deleteRow"
  | "deleteColumn";

function getTableColumnCells(
  table: HTMLTableElement,
  colIndex: number,
): HTMLTableCellElement[] {
  return Array.from(table.querySelectorAll<HTMLTableRowElement>("tr"))
    .map((row) => row.children[colIndex])
    .filter((cell): cell is HTMLTableCellElement => cell instanceof HTMLTableCellElement);
}

export function getTableColumnColorId(cell: HTMLTableCellElement): TableColumnColorId {
  const colorId = cell.dataset.docColumnColor;
  if (
    colorId &&
    TABLE_COLUMN_COLOR_OPTIONS.some((option) => option.id === colorId && option.id !== "default")
  ) {
    return colorId as TableColumnColorId;
  }

  const inlineColor = cell.style.backgroundColor.trim().toLowerCase();
  if (inlineColor) {
    const alias = TABLE_COLUMN_COLOR_ALIASES[inlineColor];
    if (alias) return alias;

    const match = TABLE_COLUMN_COLOR_OPTIONS.find(
      (option) => option.value && option.value.toLowerCase() === inlineColor,
    );
    if (match) return match.id;
  }

  return "default";
}

export function setTableColumnColor(
  targetCell: HTMLTableCellElement,
  colorId: TableColumnColorId,
): boolean {
  const table = getTableFromNode(targetCell);
  if (!table) return false;

  const option = TABLE_COLUMN_COLOR_OPTIONS.find((entry) => entry.id === colorId);
  if (!option) return false;

  const colIndex = getCellColumnIndex(targetCell);
  getTableColumnCells(table, colIndex).forEach((columnCell) => {
    if (option.value) {
      columnCell.style.backgroundColor = option.value;
      columnCell.dataset.docColumnColor = colorId;
    } else {
      columnCell.style.backgroundColor = "";
      delete columnCell.dataset.docColumnColor;
    }
  });

  return true;
}

function copyColumnColorFromCell(
  sourceCell: HTMLTableCellElement | undefined,
  targetCell: HTMLTableCellElement,
): void {
  if (!sourceCell) return;
  const colorId = getTableColumnColorId(sourceCell);
  if (colorId === "default") return;
  const option = TABLE_COLUMN_COLOR_OPTIONS.find((entry) => entry.id === colorId);
  if (!option?.value) return;
  targetCell.style.backgroundColor = option.value;
  targetCell.dataset.docColumnColor = colorId;
}

function copyColumnWidthFromCell(
  sourceCell: HTMLTableCellElement | undefined,
  targetCell: HTMLTableCellElement,
): void {
  if (!sourceCell?.style.width) return;
  targetCell.style.width = sourceCell.style.width;
}

export const MIN_TABLE_COLUMN_WIDTH = 56;

export function getTableColumnWidthsForResize(table: HTMLTableElement): number[] {
  const firstRow = table.querySelector("tr");
  if (!firstRow) return [];

  return Array.from(firstRow.children).map((cell) => {
    if (!(cell instanceof HTMLTableCellElement)) return MIN_TABLE_COLUMN_WIDTH;

    const width = cell.style.width.trim();
    if (width.endsWith("px")) {
      const parsed = Number.parseFloat(width);
      if (Number.isFinite(parsed)) return parsed;
    }

    return cell.getBoundingClientRect().width;
  });
}

export function setTableColumnWidths(table: HTMLTableElement, widths: number[]): void {
  widths.forEach((width, colIndex) => {
    const px = `${Math.max(MIN_TABLE_COLUMN_WIDTH, Math.round(width))}px`;
    getTableColumnCells(table, colIndex).forEach((cell) => {
      cell.style.width = px;
    });
  });
}

export function applyTableColumnResize(
  table: HTMLTableElement,
  colIndex: number,
  originWidths: number[],
  deltaX: number,
): void {
  const widths = [...originWidths];
  const hasNeighbor = colIndex + 1 < widths.length;

  if (hasNeighbor) {
    let left = widths[colIndex] + deltaX;
    let right = widths[colIndex + 1] - deltaX;

    if (left < MIN_TABLE_COLUMN_WIDTH) {
      const overflow = MIN_TABLE_COLUMN_WIDTH - left;
      left = MIN_TABLE_COLUMN_WIDTH;
      right -= overflow;
    }
    if (right < MIN_TABLE_COLUMN_WIDTH) {
      const overflow = MIN_TABLE_COLUMN_WIDTH - right;
      right = MIN_TABLE_COLUMN_WIDTH;
      left -= overflow;
    }

    widths[colIndex] = left;
    widths[colIndex + 1] = right;
  } else {
    widths[colIndex] = Math.max(MIN_TABLE_COLUMN_WIDTH, widths[colIndex] + deltaX);
  }

  setTableColumnWidths(table, widths);
}

export function getTableLastRowAnchorCell(
  table: HTMLTableElement,
): HTMLTableCellElement | null {
  const rows = table.querySelectorAll<HTMLTableRowElement>("tr");
  const lastRow = rows[rows.length - 1];
  if (!lastRow) return null;
  return lastRow.querySelector<HTMLTableCellElement>("th, td");
}

export function addTableRowBelowLast(table: HTMLTableElement): boolean {
  const anchorCell = getTableLastRowAnchorCell(table);
  if (!anchorCell) return false;
  return applyTableRowColumnAction("addRowBelow", anchorCell);
}

export function getTableLastColumnAnchorCell(
  table: HTMLTableElement,
): HTMLTableCellElement | null {
  const firstRow = table.querySelector("tr");
  if (!firstRow) return null;
  const cells = firstRow.querySelectorAll<HTMLTableCellElement>("th, td");
  return cells[cells.length - 1] ?? null;
}

export function addTableColumnRight(table: HTMLTableElement): boolean {
  const anchorCell = getTableLastColumnAnchorCell(table);
  if (!anchorCell) return false;
  return applyTableRowColumnAction("addColumnRight", anchorCell);
}

export function getTableCellColumnIndex(cell: HTMLTableCellElement): number {
  return getCellColumnIndex(cell);
}

export function isFirstCellInRow(cell: HTMLTableCellElement): boolean {
  return getCellColumnIndex(cell) === 0;
}

export function applyTableRowColumnAction(
  action: TableRowColumnAction,
  targetCell?: HTMLTableCellElement | null,
): boolean {
  const cell = targetCell ?? getTableCellFromSelection();
  if (!cell) return false;

  const table = getTableFromNode(cell);
  if (!table) return false;

  const row = cell.parentElement;
  if (!(row instanceof HTMLTableRowElement)) return false;

  const colIndex = getCellColumnIndex(cell);
  const section = row.parentElement;

  switch (action) {
    case "addRowAbove":
    case "addRowBelow": {
      const newRow = document.createElement("tr");
      const columnCount = row.children.length;
      for (let i = 0; i < columnCount; i += 1) {
        const sourceCell = row.children[i] as HTMLTableCellElement | undefined;
        const newCell = createCellElement(section?.tagName === "THEAD" ? "th" : "td");
        copyColumnColorFromCell(sourceCell, newCell);
        copyColumnWidthFromCell(sourceCell, newCell);
        newRow.appendChild(newCell);
      }
      if (action === "addRowAbove") {
        row.parentElement?.insertBefore(newRow, row);
      } else {
        row.parentElement?.insertBefore(newRow, row.nextSibling);
      }
      focusTableCell(newRow.children[colIndex] as HTMLTableCellElement);
      return true;
    }

    case "addColumnLeft":
    case "addColumnRight": {
      const rows = table.querySelectorAll<HTMLTableRowElement>("tr");
      rows.forEach((tableRow) => {
        const newCell = createCellElement(tableRow.parentElement?.tagName === "THEAD" ? "th" : "td");
        const reference = tableRow.children[colIndex];
        if (!reference) {
          tableRow.appendChild(newCell);
          return;
        }
        if (action === "addColumnLeft") {
          tableRow.insertBefore(newCell, reference);
          copyColumnColorFromCell(reference as HTMLTableCellElement, newCell);
          copyColumnWidthFromCell(reference as HTMLTableCellElement, newCell);
        } else {
          tableRow.insertBefore(newCell, reference.nextSibling);
          copyColumnColorFromCell(reference as HTMLTableCellElement, newCell);
          copyColumnWidthFromCell(reference as HTMLTableCellElement, newCell);
        }
      });
      const updatedRow = cell.parentElement;
      const targetIndex = action === "addColumnLeft" ? colIndex : colIndex + 1;
      const targetCell = updatedRow?.children[targetIndex];
      if (targetCell instanceof HTMLTableCellElement) focusTableCell(targetCell);
      return true;
    }

    case "deleteRow": {
      const allRows = table.querySelectorAll("tr");
      if (allRows.length <= 1) return false;

      const focusRow =
        row.nextElementSibling instanceof HTMLTableRowElement
          ? row.nextElementSibling
          : row.previousElementSibling;

      row.remove();

      if (focusRow instanceof HTMLTableRowElement) {
        const focusCell = focusRow.children[Math.min(colIndex, focusRow.children.length - 1)];
        if (focusCell instanceof HTMLTableCellElement) focusTableCell(focusCell);
      }
      return true;
    }

    case "deleteColumn": {
      const firstRow = table.querySelector("tr");
      if (!firstRow || firstRow.children.length <= 1) return false;

      table.querySelectorAll<HTMLTableRowElement>("tr").forEach((tableRow) => {
        tableRow.children[colIndex]?.remove();
      });

      const currentRow = cell.parentElement;
      const focusCell = currentRow?.children[Math.min(colIndex, (currentRow?.children.length ?? 1) - 1)];
      if (focusCell instanceof HTMLTableCellElement) focusTableCell(focusCell);
      return true;
    }

    default:
      return false;
  }
}
