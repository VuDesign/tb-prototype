import { useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";

import { DocumentInvitePopover } from "@/components/documents/DocumentInvitePopover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { displayDocumentName } from "@/services/document-service";
import { cn } from "@/lib/utils";
import type { DocumentStatus } from "@/types/workspace";

const STATUS_OPTIONS: { value: DocumentStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "in_review", label: "In review" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

const STATUS_BADGE_STYLES: Record<DocumentStatus, string> = {
  draft: "bg-slate-100 text-slate-700 ring-slate-200/80",
  in_review: "bg-amber-100 text-amber-900 ring-amber-200/80",
  published: "bg-emerald-100 text-emerald-900 ring-emerald-200/80",
  archived: "bg-stone-100 text-stone-600 ring-stone-200/80",
};

function DocumentStatusBadge({
  status,
  onStatusChange,
}: {
  status: DocumentStatus;
  onStatusChange: (status: DocumentStatus) => void;
}) {
  return (
    <Select value={status} onValueChange={(value) => onStatusChange(value as DocumentStatus)}>
      <SelectTrigger
        aria-label="Document status"
        className={cn(
          "h-7 w-auto shrink-0 justify-center rounded-full border-0 px-2.5 text-xs font-medium shadow-none ring-1 ring-inset focus:ring-2 focus:ring-ring focus:ring-offset-2 [&>span:last-child]:hidden",
          STATUS_BADGE_STYLES[status],
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {STATUS_OPTIONS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

type DocumentEditorTitleProps = {
  name: string;
  status?: DocumentStatus;
  onSave: (name: string) => void;
  onStatusChange?: (status: DocumentStatus) => void;
  /** Increment to enter edit mode (e.g. after creating a new document). */
  editTrigger?: number;
  className?: string;
};

export function DocumentEditorTitle({
  name,
  status = "draft",
  onSave,
  onStatusChange,
  editTrigger,
  className,
}: DocumentEditorTitleProps) {
  const displayName = displayDocumentName(name);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(displayName);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) setDraft(displayName);
  }, [displayName, isEditing]);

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

  const commit = () => {
    setIsEditing(false);
    const trimmed = draft.trim();
    if (trimmed && trimmed !== displayName) {
      onSave(trimmed);
    }
  };

  const cancel = () => {
    setDraft(displayName);
    setIsEditing(false);
  };

  return (
    <>
      <div className={cn("mb-4 flex items-center justify-between gap-4", className)}>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {isEditing ? (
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
              placeholder="Untitled"
              aria-label="Document title"
              className="min-w-0 flex-1 border-0 bg-transparent p-0 text-3xl font-bold tracking-tight text-foreground shadow-none outline-none placeholder:text-muted-foreground/60 focus:outline-none focus-visible:ring-0"
            />
          ) : (
            <>
              <h1
                className={cn(
                  "min-w-0 truncate text-3xl font-bold tracking-tight text-foreground",
                  !displayName && "text-muted-foreground/60",
                )}
              >
                {displayName || "Untitled"}
              </h1>
              <button
                type="button"
                aria-label="Rename document"
                title="Rename document"
                onClick={() => setIsEditing(true)}
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Pencil className="size-4" aria-hidden />
              </button>
            </>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <DocumentInvitePopover documentName={displayName || "Untitled"} />
          {onStatusChange ? (
            <DocumentStatusBadge status={status} onStatusChange={onStatusChange} />
          ) : null}
        </div>
      </div>
    </>
  );
}
