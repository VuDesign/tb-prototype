import { CHAT_WINDOW_HEIGHT, CHAT_WINDOW_WIDTH, getChatDimensions } from "@/lib/chat-canvas-constants";
import { CHAT_BOX_MARGIN, enforceThreadChatSpacing } from "@/lib/chat-collision";
import { getChatsForThreadSorted } from "@/lib/chat-thread-utils";
import type { Chat } from "@/types/workspace";

export { getChatsForThreadSorted } from "@/lib/chat-thread-utils";

const THREAD_TO_CHAT_OFFSET_X = 320;
const H_STEP = CHAT_WINDOW_WIDTH + CHAT_BOX_MARGIN;
const V_STEP = CHAT_WINDOW_HEIGHT + CHAT_BOX_MARGIN;

export type ChatBranchSpec = {
  parentIndex: number | null;
  col: number;
  row: number;
};

/** Five-chat branch tree: root → two branches → two leaves. */
export const CHAT_BRANCH_SPEC: ChatBranchSpec[] = [
  { parentIndex: null, col: 1, row: 0 },
  { parentIndex: 0, col: 2, row: -1 },
  { parentIndex: 0, col: 2, row: 1 },
  { parentIndex: 1, col: 3, row: -1 },
  { parentIndex: 2, col: 3, row: 1 },
];

export function chatPositionFromThread(
  threadCanvasX: number,
  threadCanvasY: number,
  col: number,
  row: number,
): { x: number; y: number } {
  return {
    x: threadCanvasX + THREAD_TO_CHAT_OFFSET_X + (col - 1) * H_STEP,
    y: threadCanvasY + 20 + row * V_STEP,
  };
}

export type ChatCardSide = "top" | "right" | "bottom" | "left";

export type BranchConnectionPoint = { x: number; y: number };

export type BranchConnection = {
  id: string;
  from: BranchConnectionPoint;
  to: BranchConnectionPoint;
  fromSide: ChatCardSide;
  toSide: ChatCardSide;
};

const CARD_SIDES: ChatCardSide[] = ["top", "right", "bottom", "left"];

/** Anchor at the center of a card edge. */
export function getChatSideAnchor(chat: Chat, side: ChatCardSide): BranchConnectionPoint {
  const { width, height } = getChatDimensions(chat);
  const centerX = chat.canvasX + width / 2;
  const centerY = chat.canvasY + height / 2;

  switch (side) {
    case "top":
      return { x: centerX, y: chat.canvasY };
    case "bottom":
      return { x: centerX, y: chat.canvasY + height };
    case "left":
      return { x: chat.canvasX, y: centerY };
    case "right":
      return { x: chat.canvasX + width, y: centerY };
  }
}

/** Legacy horizontal anchors (still used by outline-local arrows). */
export function getBranchAnchorPoints(chat: Chat): {
  right: BranchConnectionPoint;
  left: BranchConnectionPoint;
} {
  return {
    right: getChatSideAnchor(chat, "right"),
    left: getChatSideAnchor(chat, "left"),
  };
}

/** Pick outgoing (parent) and incoming (child) sides by shortest edge-to-edge distance. */
export function pickBranchConnectionSides(
  parent: Chat,
  child: Chat,
): { fromSide: ChatCardSide; toSide: ChatCardSide } {
  let fromSide: ChatCardSide = "right";
  let toSide: ChatCardSide = "left";
  let bestDistance = Infinity;

  for (const candidateFrom of CARD_SIDES) {
    const from = getChatSideAnchor(parent, candidateFrom);
    for (const candidateTo of CARD_SIDES) {
      const to = getChatSideAnchor(child, candidateTo);
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        fromSide = candidateFrom;
        toSide = candidateTo;
      }
    }
  }

  return { fromSide, toSide };
}

export function resolveBranchConnection(parent: Chat, child: Chat): BranchConnection {
  const { fromSide, toSide } = pickBranchConnectionSides(parent, child);
  return {
    id: `${parent.id}-${child.id}`,
    from: getChatSideAnchor(parent, fromSide),
    to: getChatSideAnchor(child, toSide),
    fromSide,
    toSide,
  };
}

const BRANCH_CURVE_LEAD = 28;

/** Cubic path that leaves/enters perpendicular to the chosen card sides. */
export function branchConnectionPath(
  from: BranchConnectionPoint,
  to: BranchConnectionPoint,
  fromSide: ChatCardSide,
  toSide: ChatCardSide,
): string {
  const lead = (side: ChatCardSide): BranchConnectionPoint => {
    switch (side) {
      case "top":
        return { x: 0, y: -BRANCH_CURVE_LEAD };
      case "bottom":
        return { x: 0, y: BRANCH_CURVE_LEAD };
      case "left":
        return { x: -BRANCH_CURVE_LEAD, y: 0 };
      case "right":
        return { x: BRANCH_CURVE_LEAD, y: 0 };
    }
  };

  const fromLead = lead(fromSide);
  const toLead = lead(toSide);
  const c1x = from.x + fromLead.x;
  const c1y = from.y + fromLead.y;
  const c2x = to.x + toLead.x;
  const c2y = to.y + toLead.y;

  return `M ${from.x} ${from.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${to.x} ${to.y}`;
}

export function collectThreadBranchConnections(chats: Chat[]): BranchConnection[] {
  const chatById = new Map(chats.map((chat) => [chat.id, chat]));

  return chats
    .filter((chat) => chat.parentChatId)
    .map((chat) => {
      const parent = chatById.get(chat.parentChatId!);
      if (!parent) return null;
      return resolveBranchConnection(parent, chat);
    })
    .filter((edge): edge is BranchConnection => edge !== null);
}

export function applyBranchLayoutToThreadChats(
  chats: Chat[],
  threadId: string,
  threadCanvasX: number,
  threadCanvasY: number,
): Chat[] {
  const sorted = getChatsForThreadSorted(chats, threadId);
  const idBySpecIndex = new Map<number, string>();

  for (let specIndex = 0; specIndex < sorted.length && specIndex < CHAT_BRANCH_SPEC.length; specIndex++) {
    idBySpecIndex.set(specIndex, sorted[specIndex].id);
  }

  const withLayout = chats.map((chat) => {
    if (chat.threadId !== threadId) return chat;
    const specIndex = sorted.findIndex((c) => c.id === chat.id);
    if (specIndex < 0 || specIndex >= CHAT_BRANCH_SPEC.length) return chat;

    const spec = CHAT_BRANCH_SPEC[specIndex];
    const parentChatId =
      spec.parentIndex === null ? null : (idBySpecIndex.get(spec.parentIndex) ?? null);
    const { x, y } = chatPositionFromThread(threadCanvasX, threadCanvasY, spec.col, spec.row);

    return {
      ...chat,
      parentChatId,
      canvasX: x,
      canvasY: y,
      canvasWidth: chat.canvasWidth ?? CHAT_WINDOW_WIDTH,
      canvasHeight: chat.canvasHeight ?? CHAT_WINDOW_HEIGHT,
    };
  });

  return enforceThreadChatSpacing(withLayout, threadId);
}
