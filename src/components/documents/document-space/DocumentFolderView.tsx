import { DocumentDeleteConfirmDialog } from "@/components/documents/DocumentDeleteConfirmDialog";
import { DocumentFolderContents } from "@/components/documents/DocumentFolderContents";
import type { DocumentNode } from "@/types/workspace";
import type { DeleteTarget } from "@/components/documents/document-space/document-space-types";

export type DocumentFolderViewProps = {
  spaceDocuments: DocumentNode[];
  spaceId: string;
  browseFolderId: string | null;
  activeDocumentId: string | null;
  pendingRenameNodeId: string | null;
  deleteTarget: DeleteTarget | null;
  handleOpenFolder: (folderId: string) => void;
  handleOpenDocument: (documentId: string) => void;
  handleCreateFolder: () => void;
  handleCreateDocument: () => void;
  handleRenameNode: (nodeId: string, name: string) => void;
  handleDeleteNode: (nodeId: string) => void;
  setDeleteTarget: React.Dispatch<React.SetStateAction<DeleteTarget | null>>;
  confirmDeleteNode: (nodeId: string) => void;
};

export function DocumentFolderView({
  spaceDocuments,
  spaceId,
  browseFolderId,
  activeDocumentId,
  pendingRenameNodeId,
  deleteTarget,
  handleOpenFolder,
  handleOpenDocument,
  handleCreateFolder,
  handleCreateDocument,
  handleRenameNode,
  handleDeleteNode,
  setDeleteTarget,
  confirmDeleteNode,
}: DocumentFolderViewProps) {
  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
      <DocumentFolderContents
        nodes={spaceDocuments}
        spaceId={spaceId}
        folderId={browseFolderId}
        activeDocumentId={activeDocumentId}
        onOpenFolder={handleOpenFolder}
        onOpenDocument={handleOpenDocument}
        onCreateFolder={handleCreateFolder}
        onCreateDocument={handleCreateDocument}
        onRenameNode={handleRenameNode}
        onDeleteNode={handleDeleteNode}
        pendingRenameNodeId={pendingRenameNodeId}
        className="min-h-0 flex-1"
      />
      {deleteTarget ? (
        <DocumentDeleteConfirmDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
          nodeName={deleteTarget.name}
          nodeKind={deleteTarget.kind}
          childCount={deleteTarget.childCount}
          onConfirm={() => confirmDeleteNode(deleteTarget.id)}
        />
      ) : null}
    </main>
  );
}
