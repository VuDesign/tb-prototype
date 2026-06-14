import { MessageSquare, MessagesSquare } from "lucide-react";

import type { ThreadNavGlyphVariant } from "@/lib/chat-thread-utils";
import { cn } from "@/lib/utils";

type SidebarNavGlyphProps = {
  variant: ThreadNavGlyphVariant;
  className?: string;
};

/** Single chat box vs overlapping pair for a branched thread. */
export function SidebarNavGlyph({ variant, className }: SidebarNavGlyphProps) {
  const Icon = variant === "thread" ? MessagesSquare : MessageSquare;
  return <Icon className={cn("size-3.5 shrink-0", className)} aria-hidden />;
}
