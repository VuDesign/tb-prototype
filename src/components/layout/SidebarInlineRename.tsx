import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

type SidebarInlineRenameProps = {
  value: string;
  onSave: (next: string) => void;
  /** Increment to enter edit mode (e.g. from a context menu). */
  editTrigger?: number;
  className?: string;
  inputClassName?: string;
  /** When false, label is plain text (use inside another clickable row). */
  interactive?: boolean;
};

const inlineEditInputClass =
  "min-w-0 w-full border-0 bg-transparent p-0 shadow-none outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0";

export function SidebarInlineRename({
  value,
  onSave,
  editTrigger,
  className,
  inputClassName,
  interactive = true,
}: SidebarInlineRenameProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) setDraft(value);
  }, [isEditing, value]);

  useEffect(() => {
    if (editTrigger === undefined || editTrigger === 0) return;
    setIsEditing(true);
  }, [editTrigger]);

  useEffect(() => {
    if (!isEditing) return;
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.select();
  }, [isEditing]);

  const commit = useCallback(() => {
    setIsEditing(false);
    if (draft.trim() !== value.trim() || !value.trim()) {
      onSave(draft);
    }
  }, [draft, onSave, value]);

  const cancel = useCallback(() => {
    setDraft(value);
    setIsEditing(false);
  }, [value]);

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
          if (e.key === "Escape") {
            e.preventDefault();
            cancel();
          }
        }}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
        className={cn(inlineEditInputClass, className, inputClassName)}
      />
    );
  }

  return (
    <span
      {...(interactive
        ? {
            role: "button" as const,
            tabIndex: 0,
            onKeyDown: (e: React.KeyboardEvent<HTMLSpanElement>) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                setIsEditing(true);
              }
            },
          }
        : {})}
      title="Double-click to rename"
      className={cn("min-w-0 truncate", className)}
      onDoubleClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsEditing(true);
      }}
    >
      {value}
    </span>
  );
}
