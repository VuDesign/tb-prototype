/** Grid placement for canvas cards (threads on space, chats on thread). */
export function canvasPositionForIndex(index: number, columnWidth = 280, rowHeight = 200): { x: number; y: number } {
  const col = index % 3;
  const row = Math.floor(index / 3);
  return {
    x: 24 + col * columnWidth,
    y: 24 + row * rowHeight,
  };
}
