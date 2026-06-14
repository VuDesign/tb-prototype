import { useEffect, useRef } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type DocumentFindBarProps = {
  query: string;
  onQueryChange: (query: string) => void;
  matchCount: number;
  activeMatchIndex: number;
  onNext: () => void;
  onPrevious: () => void;
  onClose: () => void;
  className?: string;
};

export function DocumentFindBar({
  query,
  onQueryChange,
  matchCount,
  activeMatchIndex,
  onNext,
  onPrevious,
  onClose,
  className,
}: DocumentFindBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const matchLabel =
    matchCount === 0
      ? query.trim()
        ? "No matches"
        : "Search document"
      : `${activeMatchIndex + 1} of ${matchCount}`;

  return (
    <div
      className={cn(
        "flex shrink-0 items-center gap-2 border-b bg-muted/30 px-4 py-2",
        className,
      )}
      role="search"
      aria-label="Find in document"
    >
      <Input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Find in document…"
        aria-label="Find in document"
        className="h-8 max-w-sm bg-background"
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            if (event.shiftKey) onPrevious();
            else onNext();
          }
          if (event.key === "Escape") {
            event.preventDefault();
            onClose();
          }
        }}
      />
      <span className="min-w-[5.5rem] shrink-0 text-xs text-muted-foreground">{matchLabel}</span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 shrink-0"
        aria-label="Previous match"
        disabled={matchCount === 0}
        onClick={onPrevious}
      >
        <ChevronUp className="size-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 shrink-0"
        aria-label="Next match"
        disabled={matchCount === 0}
        onClick={onNext}
      >
        <ChevronDown className="size-4" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 shrink-0"
        aria-label="Close find"
        onClick={onClose}
      >
        <X className="size-4" />
      </Button>
    </div>
  );
}
