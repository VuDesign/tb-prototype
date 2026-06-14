import { FilePlus, FileText, FolderPlus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getSpaceTypeOption } from "@/lib/space-types";

type DocumentSpaceEmptyStateProps = {
  onCreateFolder: () => void;
  onCreateDocument: () => void;
};

export function DocumentSpaceEmptyState({
  onCreateFolder,
  onCreateDocument,
}: DocumentSpaceEmptyStateProps) {
  const spaceType = getSpaceTypeOption("document");

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 p-8 text-center">
      <div className="flex size-12 items-center justify-center rounded-xl border bg-muted/40 text-muted-foreground">
        <FileText className="size-6" aria-hidden />
      </div>
      <div className="max-w-md space-y-2">
        <h2 className="text-sm font-medium">{spaceType.label} space</h2>
        <p className="text-sm text-muted-foreground">
          {spaceType.description}. Organize long-form writing in folders and documents instead of
          the canvas. Nothing here yet — create your first folder or document to get started.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button type="button" variant="outline" onClick={onCreateFolder}>
          <FolderPlus className="size-4" />
          New folder
        </Button>
        <Button type="button" onClick={onCreateDocument}>
          <FilePlus className="size-4" />
          New document
        </Button>
      </div>
    </div>
  );
}
