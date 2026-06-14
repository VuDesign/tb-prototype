export const DEFAULT_CANVAS_TOOL = "cursor" as const;

export type PlacementCanvasTool = "chat" | "document" | "import";

export type CanvasTool = typeof DEFAULT_CANVAS_TOOL | PlacementCanvasTool;

const PLACEMENT_TOOLS: PlacementCanvasTool[] = ["chat", "document", "import"];

export function isPlacementTool(tool: CanvasTool): tool is PlacementCanvasTool {
  return PLACEMENT_TOOLS.includes(tool as PlacementCanvasTool);
}

const CURSOR_HOTSPOT = 12;
const CURSOR_SIZE = 24;

function lucideCursorSvg(paths: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CURSOR_SIZE}" height="${CURSOR_SIZE}" viewBox="0 0 24 24" fill="none" stroke="#18181b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
}

const PLACEMENT_CURSOR_SVGS: Record<PlacementCanvasTool, string> = {
  chat: lucideCursorSvg(
    '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  ),
  document: lucideCursorSvg(
    '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  ),
  import: lucideCursorSvg(
    '<path d="M12 3v12"/><path d="m8 11 4 4 4-4"/><path d="M8 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4"/>',
  ),
};

const cursorUrlCache = new Map<PlacementCanvasTool, string>();

function getPlacementCursorUrl(tool: PlacementCanvasTool): string {
  const cached = cursorUrlCache.get(tool);
  if (cached) return cached;

  const url = `data:image/svg+xml,${encodeURIComponent(PLACEMENT_CURSOR_SVGS[tool])}`;
  cursorUrlCache.set(tool, url);
  return url;
}

/** CSS cursor value for the canvas viewport when a placement tool is active. */
export function getCanvasToolCursorStyle(tool: PlacementCanvasTool): string {
  return `url("${getPlacementCursorUrl(tool)}") ${CURSOR_HOTSPOT} ${CURSOR_HOTSPOT}, crosshair`;
}

/** Select a toolbar tool; deselecting a placement tool returns to the default cursor. */
export function selectCanvasTool(current: CanvasTool, next: CanvasTool): CanvasTool {
  if (next === DEFAULT_CANVAS_TOOL) {
    return DEFAULT_CANVAS_TOOL;
  }
  return current === next ? DEFAULT_CANVAS_TOOL : next;
}
