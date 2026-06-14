import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Pencil, X } from "lucide-react";

import { DocumentEditorTitle } from "@/components/documents/DocumentEditorTitle";
import { Button } from "@/components/ui/button";
import { summaryLikelyTruncated } from "@/lib/document-summary";
import { normalizeDocumentTags } from "@/services/document-service";
import { cn } from "@/lib/utils";
import type { DocumentStatus } from "@/types/workspace";

function formatDocumentDate(iso: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

type DocumentMetadataPanelProps = {
  name: string;
  summary?: string;
  tags: string[];
  status: DocumentStatus;
  createdAt: string;
  updatedAt: string;
  editTitleTrigger?: number;
  onSaveTitle: (name: string) => void;
  onTagsChange: (tags: string[]) => void;
  onStatusChange: (status: DocumentStatus) => void;
  className?: string;
};

const TAG_PASTEL_STYLES = [
  "bg-sky-100 text-sky-900 ring-sky-200/80",
  "bg-violet-100 text-violet-900 ring-violet-200/80",
  "bg-amber-100 text-amber-950 ring-amber-200/80",
  "bg-emerald-100 text-emerald-900 ring-emerald-200/80",
  "bg-rose-100 text-rose-900 ring-rose-200/80",
  "bg-teal-100 text-teal-900 ring-teal-200/80",
  "bg-fuchsia-100 text-fuchsia-900 ring-fuchsia-200/80",
  "bg-orange-100 text-orange-950 ring-orange-200/80",
] as const;

function tagPastelClass(tag: string): string {
  let hash = 0;
  for (let index = 0; index < tag.length; index += 1) {
    hash = (hash + tag.charCodeAt(index) * (index + 1)) % TAG_PASTEL_STYLES.length;
  }
  return TAG_PASTEL_STYLES[hash];
}

function DocumentTagChip({
  tag,
  onRemove,
}: {
  tag: string;
  onRemove: () => void;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        tagPastelClass(tag),
      )}
    >
      {tag}
      <button
        type="button"
        aria-label={`Remove tag ${tag}`}
        onClick={onRemove}
        className="rounded-full opacity-70 transition-opacity hover:opacity-100"
      >
        <X className="size-3" aria-hidden />
      </button>
    </span>
  );
}

function MetadataEditButton({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <Pencil className="size-3.5" aria-hidden />
    </button>
  );
}

export function DocumentMetadataPanel({
  name,
  summary,
  tags,
  status,
  createdAt,
  updatedAt,
  editTitleTrigger,
  onSaveTitle,
  onTagsChange,
  onStatusChange,
  className,
}: DocumentMetadataPanelProps) {
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [editingTags, setEditingTags] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const tagInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSummaryExpanded(false);
    setEditingTags(false);
    setTagInput("");
  }, [name, summary]);

  useEffect(() => {
    if (!editingTags) return;
    tagInputRef.current?.focus();
  }, [editingTags]);

  const showSummary = Boolean(summary?.trim());
  const canExpandSummary = summary ? summaryLikelyTruncated(summary) : false;

  const parseTagsFromInput = (raw: string): string[] =>
    raw
      .split(",")
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean);

  const appendTags = (raw: string) => {
    const next = parseTagsFromInput(raw);
    if (next.length === 0) return;
    onTagsChange(normalizeDocumentTags([...tags, ...next]));
  };

  const commitTagInput = (raw: string, closeEditor = false) => {
    appendTags(raw);
    setTagInput("");
    if (closeEditor) setEditingTags(false);
  };

  const handleTagKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === " ") {
      const pending = tagInput.trimEnd();
      if (pending.endsWith(",")) {
        event.preventDefault();
        const nextTag = pending.slice(0, -1).trim();
        if (nextTag) {
          onTagsChange(normalizeDocumentTags([...tags, nextTag]));
        }
        setTagInput("");
      }
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      commitTagInput(tagInput, true);
      return;
    }

    if (event.key === "Backspace" && !tagInput && tags.length > 0) {
      onTagsChange(tags.slice(0, -1));
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setTagInput("");
      setEditingTags(false);
    }
  };

  const closeTagEditor = () => {
    if (tagInput.trim()) commitTagInput(tagInput, true);
    else setEditingTags(false);
  };

  return (
    <section
      className={cn(
        "rounded-lg border border-border/80 bg-white px-6 py-5 shadow-sm",
        className,
      )}
      aria-label="Document details"
    >
      <DocumentEditorTitle
        name={name}
        status={status}
        editTrigger={editTitleTrigger}
        onSave={onSaveTitle}
        onStatusChange={onStatusChange}
      />

      <div className="flex flex-col gap-5 text-sm">
        {showSummary ? (
          <div className="space-y-2">
            <div className="relative">
              <p
                className={cn(
                  "whitespace-pre-wrap leading-relaxed text-foreground/90",
                  !summaryExpanded && "line-clamp-3",
                  !summaryExpanded && canExpandSummary && "pb-1",
                )}
              >
                {summary}
              </p>
              {!summaryExpanded && canExpandSummary ? (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white via-white/90 to-transparent"
                  aria-hidden
                />
              ) : null}
            </div>
            {canExpandSummary ? (
              <div className="flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-3 text-xs"
                  onClick={() => setSummaryExpanded((current) => !current)}
                >
                  {summaryExpanded ? "Show less" : "Show full summary"}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <span className="shrink-0 self-center text-muted-foreground">Tags:</span>
            {tags.length === 0 && !editingTags ? (
              <>
                <span className="text-muted-foreground">—</span>
                <MetadataEditButton label="Add tags" onClick={() => setEditingTags(true)} />
              </>
            ) : (
              <ul className="flex min-w-0 flex-wrap items-center gap-1.5">
                {tags.map((tag) => (
                  <li key={tag} className="flex items-center">
                    <DocumentTagChip
                      tag={tag}
                      onRemove={() => onTagsChange(tags.filter((item) => item !== tag))}
                    />
                  </li>
                ))}
                {editingTags ? (
                  <li className="flex min-w-[5rem] items-center">
                    <input
                      ref={tagInputRef}
                      type="text"
                      value={tagInput}
                      onChange={(event) => setTagInput(event.target.value)}
                      onKeyDown={handleTagKeyDown}
                      onBlur={closeTagEditor}
                      placeholder={tags.length === 0 ? "Add tags, comma separated…" : "Add tag…"}
                      aria-label="Add tags"
                      className="h-6 min-w-[5rem] border-0 bg-transparent p-0 text-sm text-foreground shadow-none outline-none placeholder:text-muted-foreground focus-visible:ring-0"
                    />
                  </li>
                ) : (
                  <li className="flex items-center">
                    <MetadataEditButton label="Add tags" onClick={() => setEditingTags(true)} />
                  </li>
                )}
              </ul>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Created {formatDocumentDate(createdAt)} · Updated{" "}
            {formatDocumentDate(updatedAt)}
          </p>
        </div>
      </div>
    </section>
  );
}
