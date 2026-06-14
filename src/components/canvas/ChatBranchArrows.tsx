import {
  branchConnectionPath,
  collectThreadBranchConnections,
} from "@/lib/chat-branch-layout";
import type { Chat } from "@/types/workspace";

type ChatBranchArrowsProps = {
  chats: Chat[];
  /** When arrows render inside a group, subtract this canvas offset. */
  originX?: number;
  originY?: number;
};

export function ChatBranchArrows({ chats, originX = 0, originY = 0 }: ChatBranchArrowsProps) {
  const edges = collectThreadBranchConnections(chats);
  if (edges.length === 0) return null;

  return (
    <svg
      className="pointer-events-none absolute inset-0 z-[5] h-full w-full overflow-visible"
      aria-hidden
    >
      <defs>
        <marker
          id="chat-branch-arrow"
          markerWidth="8"
          markerHeight="8"
          refX="7"
          refY="4"
          orient="auto"
        >
          <path d="M0,0 L8,4 L0,8 Z" className="fill-muted-foreground/70" />
        </marker>
      </defs>
      {edges.map((edge) => (
        <path
          key={edge.id}
          d={branchConnectionPath(
            { x: edge.from.x - originX, y: edge.from.y - originY },
            { x: edge.to.x - originX, y: edge.to.y - originY },
            edge.fromSide,
            edge.toSide,
          )}
          fill="none"
          className="stroke-muted-foreground/60"
          strokeWidth={1.5}
          markerEnd="url(#chat-branch-arrow)"
        />
      ))}
    </svg>
  );
}
