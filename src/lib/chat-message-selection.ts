export type MessageTextSelection = {
  /** Workspace chat entity id (from data-chat-id). */
  chatId: string;
  /** Demo message bubble id (from data-chat-message-id). */
  bubbleId: string;
  text: string;
  start: number;
  end: number;
  rect: DOMRect;
};

function getTextOffsetWithin(root: HTMLElement, targetNode: Node, targetOffset: number): number {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let count = 0;
  let node: Node | null = walker.nextNode();
  while (node) {
    if (node === targetNode) {
      return count + targetOffset;
    }
    count += node.textContent?.length ?? 0;
    node = walker.nextNode();
  }
  return count;
}

function findMessageElement(node: Node | null): HTMLElement | null {
  if (!node) return null;
  const el = node instanceof HTMLElement ? node : node.parentElement;
  return el?.closest<HTMLElement>("[data-chat-message-id]") ?? null;
}

function findChatId(node: Node | null): string | null {
  const messageEl = findMessageElement(node);
  if (!messageEl) return null;
  const chatRoot = messageEl.closest<HTMLElement>("[data-chat-id]");
  return chatRoot?.dataset.chatId ?? null;
}

/** Reads the current window selection if it lies inside a chat message bubble. */
export function readMessageTextSelection(): MessageTextSelection | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;

  const range = sel.getRangeAt(0);
  const text = sel.toString().trim();
  if (!text) return null;

  const startEl = findMessageElement(range.startContainer);
  const endEl = findMessageElement(range.endContainer);
  if (!startEl || !endEl || startEl !== endEl) return null;

  const bubbleId = startEl.dataset.chatMessageId;
  const chatId = findChatId(range.startContainer);
  if (!bubbleId || !chatId) return null;

  const start = getTextOffsetWithin(startEl, range.startContainer, range.startOffset);
  const end = getTextOffsetWithin(endEl, range.endContainer, range.endOffset);
  const normalizedStart = Math.min(start, end);
  const normalizedEnd = Math.max(start, end);

  return {
    chatId,
    bubbleId,
    text,
    start: normalizedStart,
    end: normalizedEnd,
    rect: range.getBoundingClientRect(),
  };
}

export function clearWindowSelection(): void {
  window.getSelection()?.removeAllRanges();
}
