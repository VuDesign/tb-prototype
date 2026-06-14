import { useCallback, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";

import { cn } from "@/lib/utils";

type NewCanvasSidebarControlProps = {
  isNaming: boolean;
  onStartNaming: () => void;
  onCancel: () => void;
  onCreate: (name: string) => void | Promise<void>;
  disabled?: boolean;
};

export function NewCanvasSidebarControl({
  isNaming,
  onStartNaming,
  onCancel,
  onCreate,
  disabled,
}: NewCanvasSidebarControlProps) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const isCommittingRef = useRef(false);

  useEffect(() => {
    if (!isNaming) {
      setDraft("");
      return;
    }
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.select();
  }, [isNaming]);

  const commit = useCallback(async () => {
    const name = draft.trim();
    if (!name) {
      onCancel();
      return;
    }
    isCommittingRef.current = true;
    try {
      await onCreate(name);
      setDraft("");
    } finally {
      isCommittingRef.current = false;
    }
  }, [draft, onCancel, onCreate]);

  if (isNaming) {
    return (
      <li className="w-full min-w-0 list-none py-0.5">
        <input
          ref={inputRef}
          type="text"
          value={draft}
          placeholder="Canvas name"
          disabled={disabled}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void commit();
            }
            if (event.key === "Escape") {
              event.preventDefault();
              onCancel();
            }
          }}
          onBlur={() => {
            if (!isCommittingRef.current) onCancel();
          }}
          className={cn(
            "h-8 w-full min-w-0 rounded-md border border-sidebar-border bg-sidebar px-2 text-xs",
            "outline-none ring-sidebar-ring focus-visible:ring-2",
            disabled && "opacity-50",
          )}
          aria-label="New canvas name"
        />
      </li>
    );
  }

  return (
    <li className="w-full min-w-0 list-none py-0.5">
      <button
        type="button"
        disabled={disabled}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onStartNaming();
        }}
        className={cn(
          "flex h-8 w-full min-w-0 items-center gap-2 rounded-md px-2 text-xs text-muted-foreground",
          "outline-none ring-sidebar-ring transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2",
          disabled && "pointer-events-none opacity-50",
        )}
      >
        <Plus className="size-3.5 shrink-0" />
        <span>New Canvas</span>
      </button>
    </li>
  );
}
