import {
  branchConnectionPath,
  collectThreadBranchConnections,
} from "@/lib/chat-branch-layout";
import type { Chat } from "@/types/workspace";

type ChatBranchConnectionsProps = {
  chats: Chat[];
  /** Unique per thread so SVG marker ids do not clash. */
  threadId: string;
};

/** Connector lines between parent and child chats in canvas world coordinates. */
export function ChatBranchConnections({ chats, threadId }: ChatBranchConnectionsProps) {
  const edges = collectThreadBranchConnections(chats);
  if (edges.length === 0) return null;
  const markerId = `chat-branch-arrow-${threadId}`;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const edge of edges) {
    minX = Math.min(minX, edge.from.x, edge.to.x);
    minY = Math.min(minY, edge.from.y, edge.to.y);
    maxX = Math.max(maxX, edge.from.x, edge.to.x);
    maxY = Math.max(maxY, edge.from.y, edge.to.y);
  }

  const pad = 36;
  const left = minX - pad;
  const top = minY - pad;
  const width = maxX - minX + pad * 2;
  const height = maxY - minY + pad * 2;

  return (
    <svg
      className="pointer-events-none absolute z-[5] overflow-visible"
      style={{ left, top, width, height }}
      aria-hidden
    >
      <defs>
        <marker
          id={markerId}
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
            { x: edge.from.x - left, y: edge.from.y - top },
            { x: edge.to.x - left, y: edge.to.y - top },
            edge.fromSide,
            edge.toSide,
          )}
          fill="none"
          className="stroke-muted-foreground/60"
          strokeWidth={1.5}
          markerEnd={`url(#${markerId})`}
        />
      ))}
    </svg>
  );
}
