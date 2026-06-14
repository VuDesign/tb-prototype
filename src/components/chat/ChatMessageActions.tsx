import { useState, type ReactNode } from "react";
import {
  AtSign,
  Copy,
  Diamond,
  FileText,
  GitBranch,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { toast } from "sonner";

import type { ChatSelectionActionPayload } from "@/components/chat/ChatCardMessages";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type ChatMessageActionsProps = {
  chatId: string;
  messageId: string;
  content: string;
  align?: "start" | "end";
  onBranch?: (payload: ChatSelectionActionPayload) => void;
  onPromoteToDocument?: (payload: ChatSelectionActionPayload) => void;
  onPromoteToComponent?: (payload: ChatSelectionActionPayload) => void;
  onTag?: (payload: ChatSelectionActionPayload) => void;
};

const actionButtonClass =
  "h-6 w-6 shrink-0 rounded-md text-muted-foreground/50 hover:bg-accent hover:text-muted-foreground";
const actionIconClass = "h-4 w-4";
const actionBlockClass = "flex items-center gap-1";
const actionToolbarClass = "flex items-center gap-1";

function ActionBlock({ children }: { children: ReactNode }) {
  return <div className={actionBlockClass}>{children}</div>;
}

function ActionDivider() {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      className="mx-1 h-4 w-px shrink-0 bg-border/60"
    />
  );
}

function buildMessagePayload(
  chatId: string,
  messageId: string,
  content: string,
): ChatSelectionActionPayload {
  return {
    chatId,
    bubbleId: messageId,
    text: content,
    start: 0,
    end: content.length,
  };
}

export function ChatMessageActions({
  chatId,
  messageId,
  content,
  align = "start",
  onBranch,
  onPromoteToDocument,
  onPromoteToComponent,
  onTag,
}: ChatMessageActionsProps) {
  const [feedback, setFeedback] = useState<"like" | "dislike" | null>(null);

  const payload = buildMessagePayload(chatId, messageId, content);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Could not copy message");
    }
  };

  const runAction = (
    handler: ((p: ChatSelectionActionPayload) => void) | undefined,
    fallbackLabel: string,
  ) => {
    if (handler) {
      handler(payload);
      return;
    }
    toast.message(`${fallbackLabel} — coming soon`);
  };

  return (
    <TooltipProvider delayDuration={300}>
      <div
        role="toolbar"
        aria-label="Message actions"
        className={cn(actionToolbarClass, align === "end" && "justify-end")}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        <ActionBlock>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={cn(
                  actionButtonClass,
                  feedback === "like" && "bg-accent text-muted-foreground",
                )}
                aria-label="Like response"
                aria-pressed={feedback === "like"}
                onClick={() => setFeedback((prev) => (prev === "like" ? null : "like"))}
              >
                <ThumbsUp className={actionIconClass} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Like</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={cn(
                  actionButtonClass,
                  feedback === "dislike" && "bg-accent text-muted-foreground",
                )}
                aria-label="Dislike response"
                aria-pressed={feedback === "dislike"}
                onClick={() => setFeedback((prev) => (prev === "dislike" ? null : "dislike"))}
              >
                <ThumbsDown className={actionIconClass} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Dislike</TooltipContent>
          </Tooltip>
        </ActionBlock>

        <ActionDivider />

        <ActionBlock>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={actionButtonClass}
                aria-label="Branch from message"
                onClick={() => runAction(onBranch, "Branch")}
              >
                <GitBranch className={actionIconClass} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Branch</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={actionButtonClass}
                aria-label="Promote to document"
                onClick={() => runAction(onPromoteToDocument, "Document")}
              >
                <FileText className={actionIconClass} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Document</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={actionButtonClass}
                aria-label="Promote to component"
                onClick={() => runAction(onPromoteToComponent, "Component")}
              >
                <Diamond className={actionIconClass} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Component</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={actionButtonClass}
                aria-label="Tag message"
                onClick={() => runAction(onTag, "Tag")}
              >
                <AtSign className={actionIconClass} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Tag</TooltipContent>
          </Tooltip>
        </ActionBlock>

        <ActionDivider />

        <ActionBlock>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={actionButtonClass}
                aria-label="Copy message"
                onClick={() => void handleCopy()}
              >
                <Copy className={actionIconClass} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Copy</TooltipContent>
          </Tooltip>
        </ActionBlock>
      </div>
    </TooltipProvider>
  );
}
