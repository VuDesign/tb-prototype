import { ChatBranchArrows } from "@/components/canvas/ChatBranchArrows";
import {
  computeChatsBoundingLayout,
  THREAD_GROUP_PADDING,
  threadGroupArrowOrigin,
} from "@/lib/thread-group-layout";
import type { Chat } from "@/types/workspace";

const THREAD_OUTLINE_STROKE_PX = 2;
const THREAD_OUTLINE_DASH_PX = 8;
const THREAD_OUTLINE_GAP_PX = 8;
const THREAD_OUTLINE_RADIUS_PX = 6;

type BranchedChatsOutlineProps = {
  chats: Chat[];
};

/** Dashed frame and branch arrows; chats render separately at their canvas coordinates. */
export function BranchedChatsOutline({ chats }: BranchedChatsOutlineProps) {
  const layout = computeChatsBoundingLayout(chats);
  if (!layout) return null;

  const arrowOrigin = threadGroupArrowOrigin(layout);

  return (
    <div
      data-thread-branch-outline
      className="pointer-events-none absolute z-[5]"
      style={{
        left: layout.left,
        top: layout.top,
        width: layout.width,
        height: layout.height,
      }}
    >
      <div
        className="absolute rounded-md bg-muted/10"
        style={{
          left: THREAD_GROUP_PADDING,
          top: THREAD_GROUP_PADDING,
          width: layout.innerWidth,
          height: layout.innerHeight,
        }}
      >
        <svg
          className="pointer-events-none absolute inset-0 text-primary/50"
          width={layout.innerWidth}
          height={layout.innerHeight}
          aria-hidden
        >
          <rect
            x={THREAD_OUTLINE_STROKE_PX / 2}
            y={THREAD_OUTLINE_STROKE_PX / 2}
            width={layout.innerWidth - THREAD_OUTLINE_STROKE_PX}
            height={layout.innerHeight - THREAD_OUTLINE_STROKE_PX}
            rx={THREAD_OUTLINE_RADIUS_PX}
            ry={THREAD_OUTLINE_RADIUS_PX}
            fill="none"
            stroke="currentColor"
            strokeWidth={THREAD_OUTLINE_STROKE_PX}
            strokeDasharray={`${THREAD_OUTLINE_DASH_PX} ${THREAD_OUTLINE_GAP_PX}`}
          />
        </svg>
        <ChatBranchArrows chats={chats} originX={arrowOrigin.x} originY={arrowOrigin.y} />
      </div>
    </div>
  );
}
