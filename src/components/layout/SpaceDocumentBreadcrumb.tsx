import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { displayDocumentName } from "@/services/document-service";
import { cn } from "@/lib/utils";
import type { DocumentNodeKind } from "@/types/workspace";

export type SpaceDocumentBreadcrumbItem = {
  id: string;
  name: string;
  kind?: DocumentNodeKind;
};

type SpaceDocumentBreadcrumbProps = {
  spaceName: string;
  /** Path from root to the current folder or document (excludes space name). */
  items: SpaceDocumentBreadcrumbItem[];
  /** Navigate to space document root (no folder/document selected). */
  onSpaceRoot: () => void;
  /** Navigate to a folder or document in the path. */
  onSelectItem: (id: string) => void;
  onBack: () => void;
  className?: string;
};

function CrumbSeparator() {
  return (
    <span className="shrink-0 text-sm font-normal text-muted-foreground" aria-hidden>
      /
    </span>
  );
}

const crumbClass =
  "truncate text-sm font-normal text-muted-foreground transition-colors hover:text-foreground";

function formatCrumbName(item: SpaceDocumentBreadcrumbItem): string {
  return item.kind === "document" ? displayDocumentName(item.name) : item.name;
}

export function SpaceDocumentBreadcrumb({
  spaceName,
  items,
  onSpaceRoot,
  onSelectItem,
  onBack,
  className,
}: SpaceDocumentBreadcrumbProps) {
  return (
    <nav
      aria-label="Document location"
      className={cn("flex min-w-0 flex-1 items-center gap-2 overflow-hidden", className)}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 shrink-0"
        onClick={onBack}
        aria-label="Go back"
      >
        <ArrowLeft className="size-4" aria-hidden />
      </Button>
      <button
        type="button"
        onClick={onSpaceRoot}
        className="shrink-0 truncate text-base font-semibold tracking-tight transition-colors hover:text-primary"
      >
        {spaceName}
      </button>

      {items.length > 0 ? (
        <ol className="flex min-w-0 items-center gap-2 overflow-hidden">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;
            return (
              <li key={item.id} className="flex min-w-0 items-center gap-2">
                <CrumbSeparator />
                {isLast ? (
                  <span className={cn(crumbClass, "min-w-0")} aria-current="page">
                    {formatCrumbName(item)}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectItem(item.id)}
                    className={cn(crumbClass, "min-w-0 max-w-[12rem]")}
                  >
                    {formatCrumbName(item)}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <>
          <CrumbSeparator />
          <span className={cn(crumbClass, "shrink-0")} aria-current="page">
            Documents
          </span>
        </>
      )}
    </nav>
  );
}
