/** Chrome layout for the space canvas canvas viewport. */
export const SPACE_CANVAS_VARIANT = {
  /** Canvas has chats — bottom floating toolbar, no center empty overlay. */
  canvas: "canvas",
  /** No canvas selected, or selected canvas has no chats — center empty state. */
  canvasEmpty: "canvas-empty",
} as const;

export type SpaceCanvasVariant =
  (typeof SPACE_CANVAS_VARIANT)[keyof typeof SPACE_CANVAS_VARIANT];

export function resolveSpaceCanvasVariant(options: {
  canvasHasChats: boolean;
  hasActiveCanvas: boolean;
  importScreenOpen?: boolean;
}): SpaceCanvasVariant {
  if (options.importScreenOpen) {
    return SPACE_CANVAS_VARIANT.canvas;
  }
  const isEmpty = !options.hasActiveCanvas || !options.canvasHasChats;
  return isEmpty ? SPACE_CANVAS_VARIANT.canvasEmpty : SPACE_CANVAS_VARIANT.canvas;
}

export function showsCanvasFloatingToolbar(variant: SpaceCanvasVariant): boolean {
  return variant === SPACE_CANVAS_VARIANT.canvas;
}

export function showsCanvasEmptyOverlay(variant: SpaceCanvasVariant): boolean {
  return variant === SPACE_CANVAS_VARIANT.canvasEmpty;
}
