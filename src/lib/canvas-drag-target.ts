/** Elements that should not start a canvas item drag (composer, menus, resize, etc.). */
export function shouldSkipCanvasItemDrag(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return true;
  return Boolean(
    target.closest(
      "[data-resize-handle], button, input, textarea, a[href], [role='menu'], [role='menuitem'], [contenteditable='true']",
    ),
  );
}
