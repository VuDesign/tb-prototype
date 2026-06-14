import { useCallback, useLayoutEffect, useRef } from "react";
import { ArrowUp, ChevronDown, Diamond, Square } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CHAT_MESSAGES_MAX_WIDTH } from "@/lib/chat-canvas-constants";
import { cn } from "@/lib/utils";

export type ChatCardComposerProps = {
  placeholder?: string;
  sendLabel?: string;
  stopLabel?: string;
  modelLabel?: string;
  onSend?: (text: string) => void | Promise<void>;
  onStopReply?: () => void;
  awaitingReply?: boolean;
  /** Bumps when messages change so we can restore focus after parent re-renders. */
  conversationLength?: number;
  /** Cap and center the composer (canvas cards). */
  constrainWidth?: boolean;
  /** Prefill the input (e.g. branched excerpt) without sending. */
  initialDraft?: string;
  className?: string;
};

const FOCUS_RETAIN_MS = 4000;
/** Max height of the message input area while typing (px). */
const COMPOSER_INPUT_MAX_HEIGHT_PX = 280;

function syncComposerTextareaHeight(textarea: HTMLTextAreaElement) {
  textarea.style.height = "0px";
  const contentHeight = textarea.scrollHeight;
  const nextHeight = Math.min(contentHeight, COMPOSER_INPUT_MAX_HEIGHT_PX);
  textarea.style.height = `${nextHeight}px`;
  textarea.style.overflowY =
    contentHeight > COMPOSER_INPUT_MAX_HEIGHT_PX ? "auto" : "hidden";
}

function focusComposerInput(
  textarea: HTMLTextAreaElement | null,
  options?: { force?: boolean },
): void {
  if (!textarea) return;

  const active = document.activeElement;
  const composerRoot = textarea.closest("[data-chat-composer]");
  const focusStillInComposer =
    active === textarea ||
    !active ||
    active === document.body ||
    (active instanceof HTMLElement &&
      (active === textarea ||
        active.closest("[data-composer-control]") ||
        (composerRoot?.contains(active) ?? false)));

  if (!options?.force && !focusStillInComposer) return;

  textarea.focus({ preventScroll: true });
  const end = textarea.value.length;
  textarea.setSelectionRange(end, end);
}

/**
 * Stacked composer: borderless input on top, agent/model controls + send below.
 * Enter sends; Shift+Enter inserts a newline. Input stays enabled while the model replies.
 */
export function ChatCardComposer({
  placeholder = "Message…",
  sendLabel = "Send message",
  stopLabel = "Stop response",
  modelLabel = "Composer 2.5 Fast",
  onSend,
  onStopReply,
  awaitingReply = false,
  conversationLength = 0,
  constrainWidth = false,
  initialDraft,
  className,
}: ChatCardComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const draftRef = useRef(initialDraft ?? "");
  const retainFocusUntilRef = useRef(0);
  const prevAwaitingReplyRef = useRef(awaitingReply);
  const stopBubble = (e: React.MouseEvent | React.PointerEvent) => e.stopPropagation();

  /** Prevent buttons from stealing focus from the textarea on click. */
  const keepFocusOnControlPointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    stopBubble(e);
  };

  const markRetainFocus = useCallback(() => {
    retainFocusUntilRef.current = performance.now() + FOCUS_RETAIN_MS;
  }, []);

  const scheduleRefocus = useCallback((force = false) => {
    focusComposerInput(textareaRef.current, { force });
    queueMicrotask(() => focusComposerInput(textareaRef.current, { force }));
    window.setTimeout(() => focusComposerInput(textareaRef.current, { force }), 0);
    window.setTimeout(() => focusComposerInput(textareaRef.current, { force }), 50);
  }, []);

  const submit = useCallback(() => {
    const text = draftRef.current.trim();
    if (!text || !onSend) return;

    draftRef.current = "";
    if (textareaRef.current) {
      textareaRef.current.value = "";
      syncComposerTextareaHeight(textareaRef.current);
    }
    markRetainFocus();
    scheduleRefocus(true);
    void onSend(text);
  }, [markRetainFocus, onSend, scheduleRefocus]);

  useLayoutEffect(() => {
    if (!initialDraft || !textareaRef.current) return;
    textareaRef.current.value = initialDraft;
    draftRef.current = initialDraft;
    syncComposerTextareaHeight(textareaRef.current);
  }, [initialDraft]);

  useLayoutEffect(() => {
    const replyJustFinished = prevAwaitingReplyRef.current && !awaitingReply;
    prevAwaitingReplyRef.current = awaitingReply;

    if (awaitingReply) {
      markRetainFocus();
      scheduleRefocus(true);
      return;
    }

    if (replyJustFinished) {
      markRetainFocus();
      scheduleRefocus(true);
      return;
    }

    if (performance.now() <= retainFocusUntilRef.current) {
      scheduleRefocus();
    }
  }, [awaitingReply, conversationLength, markRetainFocus, scheduleRefocus]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter") return;
    if (e.shiftKey) return;
    e.preventDefault();
    submit();
  };

  const onInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    draftRef.current = e.target.value;
    syncComposerTextareaHeight(e.target);
  };

  const handlePrimaryAction = (e: React.MouseEvent) => {
    stopBubble(e);
    if (awaitingReply) {
      onStopReply?.();
      markRetainFocus();
      scheduleRefocus(true);
      return;
    }
    submit();
  };

  return (
    <footer className={cn("shrink-0 p-2", className)} data-chat-composer>
      <div
        className={cn(constrainWidth && "mx-auto w-full")}
        style={constrainWidth ? { maxWidth: CHAT_MESSAGES_MAX_WIDTH } : undefined}
      >
        <div className="overflow-hidden rounded-input border border-border/70 bg-muted/70">
        <div className="px-3 pt-2.5">
          <textarea
            ref={textareaRef}
            rows={1}
            placeholder={placeholder}
            defaultValue={initialDraft ?? ""}
            style={{ maxHeight: COMPOSER_INPUT_MAX_HEIGHT_PX }}
            className="flex min-h-9 w-full resize-none border-0 bg-transparent p-0 text-sm leading-relaxed text-foreground shadow-none placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-0"
            onClick={stopBubble}
            onPointerDown={stopBubble}
            onChange={onInputChange}
            onKeyDown={onKeyDown}
          />
        </div>

        <div className="flex items-center gap-1.5 px-2 pb-2 pt-0.5">
          <button
            type="button"
            data-composer-control
            className="inline-flex h-7 shrink-0 items-center gap-0.5 rounded-full border border-border/60 bg-background/90 px-2 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
            aria-label="Agent mode"
            onPointerDown={keepFocusOnControlPointerDown}
            onClick={stopBubble}
          >
            <Diamond className="h-3.5 w-3.5" aria-hidden />
            <ChevronDown className="h-3 w-3 opacity-60" aria-hidden />
          </button>

          <button
            type="button"
            data-composer-control
            className="inline-flex h-7 min-w-0 flex-1 items-center justify-center gap-0.5 rounded-full px-2 text-xs text-muted-foreground transition-colors hover:bg-background/80 hover:text-foreground"
            aria-label="Select model"
            onPointerDown={keepFocusOnControlPointerDown}
            onClick={stopBubble}
          >
            <span className="truncate">{modelLabel}</span>
            <ChevronDown className="h-3 w-3 shrink-0 opacity-60" aria-hidden />
          </button>

          <Button
            type="button"
            size="icon"
            variant="secondary"
            data-composer-control
            className="h-8 w-8 shrink-0 rounded-full bg-foreground text-background hover:bg-foreground/90 hover:text-background"
            aria-label={awaitingReply ? stopLabel : sendLabel}
            onPointerDown={keepFocusOnControlPointerDown}
            onClick={handlePrimaryAction}
          >
            {awaitingReply ? (
              <Square className="h-3.5 w-3.5 fill-current" strokeWidth={0} />
            ) : (
              <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
            )}
          </Button>
        </div>
      </div>
      </div>
    </footer>
  );
}
