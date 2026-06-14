import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { displayDocumentName } from "@/services/document-service";

type DocumentDeleteConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  nodeName: string;
  nodeKind: "folder" | "document";
  childCount?: number;
  onConfirm: () => void;
};

export function DocumentDeleteConfirmDialog({
  open,
  onOpenChange,
  nodeName,
  nodeKind,
  childCount = 0,
  onConfirm,
}: DocumentDeleteConfirmDialogProps) {
  const displayName =
    nodeKind === "document" ? displayDocumentName(nodeName) : nodeName;

  const description =
    nodeKind === "folder" && childCount > 0
      ? `This will permanently delete "${displayName}" and ${childCount} item${childCount === 1 ? "" : "s"} inside it. This cannot be undone.`
      : `This will permanently delete "${displayName}". This cannot be undone.`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Delete {nodeKind === "folder" ? "folder" : "document"}?</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
