import { ListTree } from "lucide-react";

import type { DocumentOutlineItem } from "@/lib/document-outline";
import { cn } from "@/lib/utils";

type DocumentOutlinePanelProps = {
  items: DocumentOutlineItem[];
  activeHeadingId?: string | null;
  onSelect: (headingId: string) => void;
  onClose: () => void;
  className?: string;
};

const levelIndent: Record<DocumentOutlineItem["level"], string> = {
  1: "pl-2",
  2: "pl-5",
  3: "pl-8",
};

export function DocumentOutlinePanel({
  items,
  activeHeadingId,
  onSelect,
  onClose,
  className,
}: DocumentOutlinePanelProps) {
  return (
    <aside
      className={cn(
        "flex w-60 shrink-0 flex-col border-l bg-background",
        className,
      )}
      aria-label="Document outline"
    >
      <div className="flex h-11 shrink-0 items-center justify-between border-b px-3">
        <div className="flex items-center gap-2 text-sm font-medium">
          <ListTree className="size-4 text-muted-foreground" aria-hidden />
          Outline
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          Hide
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {items.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-muted-foreground">
            Add headings to build an outline.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelect(item.id)}
                  className={cn(
                    "w-full truncate rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted",
                    levelIndent[item.level],
                    item.level === 1 && "font-medium",
                    item.level === 3 && "text-muted-foreground",
                    activeHeadingId === item.id && "bg-muted text-foreground",
                  )}
                  title={item.text}
                >
                  {item.text}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
