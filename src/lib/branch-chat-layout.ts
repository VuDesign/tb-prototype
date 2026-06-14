import { getChatDimensions } from "@/lib/chat-canvas-constants";
import { CHAT_BOX_MARGIN, resolveChatPosition } from "@/lib/chat-collision";
import type { Chat } from "@/types/workspace";

/** Place a new branched chat to the right of its parent, preserving parentChatId. */
export function placeBranchedChildBesideParent(
  parent: Chat,
  child: Chat,
  threadChats: Chat[],
  options?: { title?: string; sourceExcerpt?: string },
): Chat {
  const { width: parentWidth, height: parentHeight } = getChatDimensions(parent);
  const { height: childHeight } = getChatDimensions(child);
  const targetX = parent.canvasX + parentWidth + CHAT_BOX_MARGIN;
  const targetY = parent.canvasY + Math.max(0, (parentHeight - childHeight) / 2);
  const peers = [...threadChats.filter((c) => c.id !== child.id), child];
  const resolved = resolveChatPosition(child, targetX, targetY, peers);

  return {
    ...child,
    parentChatId: parent.id,
    canvasX: resolved.x,
    canvasY: resolved.y,
    title: options?.title?.trim() || child.title,
    sourceExcerpt: options?.sourceExcerpt?.trim() || child.sourceExcerpt,
  };
}
