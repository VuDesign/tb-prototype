import type { RefObject } from "react";

import { DocumentDeleteConfirmDialog } from "@/components/documents/DocumentDeleteConfirmDialog";
import { DocumentEditorToolbar } from "@/components/documents/DocumentEditorToolbar";
import { DocumentMetadataPanel } from "@/components/documents/DocumentMetadataPanel";
import { DocumentFindBar } from "@/components/documents/DocumentFindBar";
import { DocumentInsertLinkDialog } from "@/components/documents/DocumentInsertLinkDialog";
import { DocumentLinkSuggestionsMenu } from "@/components/documents/DocumentLinkSuggestionsMenu";
import { DocumentOutlinePanel } from "@/components/documents/DocumentOutlinePanel";
import { DocumentEntityLinkPopover } from "@/components/documents/DocumentEntityLinkPopover";
import { DocumentImageControls } from "@/components/documents/DocumentImageControls";
import { DocumentRichTextEditor } from "@/components/documents/DocumentRichTextEditor";
import { DocumentTableCellMenu } from "@/components/documents/DocumentTableCellMenu";
import { DocumentTableHoverControls } from "@/components/documents/DocumentTableHoverControls";
import {
  type DocumentSaveStatus,
} from "@/components/documents/DocumentSaveIndicator";
import { DocumentSaveIndicator } from "@/components/documents/DocumentSaveIndicator";
import type { useDocumentEditorHistory } from "@/hooks/use-document-editor-history";
import type { useDocumentEntityLinkHover } from "@/hooks/use-document-entity-link-hover";
import type { useDocumentImageDrop } from "@/hooks/use-document-image-drop";
import type { useDocumentImageSelection } from "@/hooks/use-document-image-selection";
import type { useDocumentTableHoverControls } from "@/hooks/use-document-table-hover-controls";
import type { DocumentLinkTarget } from "@/lib/document-links";
import type { DocumentFormatAction } from "@/lib/document-editor-format";
import type { DocumentOutlineItem } from "@/lib/document-outline";
import type { ProjectEntityLinkTarget } from "@/lib/project-entity-links";
import type { TableRowColumnAction } from "@/lib/document-table";
import { normalizeDocumentTags } from "@/services/document-service";
import type { DocumentNode, DocumentStatus } from "@/types/workspace";
import type { DeleteTarget } from "@/components/documents/document-space/document-space-types";
import { cn } from "@/lib/utils";

export type DocumentEditorViewProps = {
  activeNode: DocumentNode;
  getDocument: (id: string) => DocumentNode | undefined;
  draftTags: string[];
  draftStatus: DocumentStatus;
  titleRenameTrigger: number;
  draftContent: string;
  saveStatus: DocumentSaveStatus;
  findOpen: boolean;
  findQuery: string;
  findMatchCount: number;
  findMatchIndex: number;
  outlineOpen: boolean;
  outlineItems: DocumentOutlineItem[];
  activeHeadingId: string | null;
  activeFormats: Set<DocumentFormatAction>;
  tableActive: boolean;
  imageDropActive: boolean;
  dropZoneProps: ReturnType<typeof useDocumentImageDrop>["dropZoneProps"];
  selectedImageRect: ReturnType<typeof useDocumentImageSelection>["overlayRect"];
  selectedImageFit: ReturnType<typeof useDocumentImageSelection>["fit"];
  columnHover: ReturnType<typeof useDocumentTableHoverControls>["columnHover"];
  rowHover: ReturnType<typeof useDocumentTableHoverControls>["rowHover"];
  tableAddRow: ReturnType<typeof useDocumentTableHoverControls>["tableAddRow"];
  tableAddColumn: ReturnType<typeof useDocumentTableHoverControls>["tableAddColumn"];
  tableHoverMenu: ReturnType<typeof useDocumentTableHoverControls>["openMenu"];
  tableMenuOpen: boolean;
  tableMenuPosition: { top: number; left: number } | null;
  entitySuggestionsOpen: boolean;
  entityPosition: { top: number; left: number } | null;
  entitySuggestions: ProjectEntityLinkTarget[];
  entityActiveIndex: number;
  entityLinkHover: ReturnType<typeof useDocumentEntityLinkHover>["hover"];
  linkDialogOpen: boolean;
  linkDialogInitial: { url: string; text: string };
  linkTargets: DocumentLinkTarget[];
  deleteTarget: DeleteTarget | null;
  editorRef: RefObject<HTMLDivElement | null>;
  editorPageRef: RefObject<HTMLDivElement | null>;
  editorScrollRef: RefObject<HTMLDivElement | null>;
  editorHistory: ReturnType<typeof useDocumentEditorHistory>;
  handleFormat: (action: DocumentFormatAction) => void;
  handleUndo: () => void;
  handleRedo: () => void;
  handleOpenLinkDialog: () => void;
  handleRemoveLink: () => void;
  handleOpenFind: () => void;
  handleToggleOutline: () => void;
  handleInsertTable: (rows: number, cols: number) => void;
  handleTableAction: (action: TableRowColumnAction) => void;
  handleFindQueryChange: (query: string) => void;
  handleFindNext: () => void;
  handleFindPrevious: () => void;
  handleCloseFind: () => void;
  handleRenameNode: (nodeId: string, name: string) => void;
  setPendingRenameNodeId: React.Dispatch<React.SetStateAction<string | null>>;
  setDraftTags: React.Dispatch<React.SetStateAction<string[]>>;
  setDraftStatus: React.Dispatch<React.SetStateAction<DocumentStatus>>;
  handleEditorChange: (html: string) => void;
  handleEditorSelectionChange: () => void;
  handleProjectEntityLinkClick: (link: {
    projectId: string;
    spaceId: string;
    nodeId?: string;
    href: string;
  }) => void;
  handleEditorKeyDown: (event: React.KeyboardEvent<HTMLDivElement>) => void;
  refreshEntityLinkSuggestions: () => void;
  handleTableContextMenu: (event: React.MouseEvent<HTMLDivElement>) => void;
  onEditorPointerDown: (event: React.PointerEvent<HTMLDivElement>) => void;
  syncEditorStateFromDom: (recordImmediate?: boolean) => void;
  handleSelectedImageFitChange: ReturnType<
    typeof useDocumentImageSelection
  >["handleFitChange"];
  handleSelectedImageResize: ReturnType<
    typeof useDocumentImageSelection
  >["handleResizePointerDown"];
  setTableHoverMenu: ReturnType<typeof useDocumentTableHoverControls>["setOpenMenu"];
  handleTableHoverAction: ReturnType<typeof useDocumentTableHoverControls>["handleAction"];
  handleTableColumnColorChange: ReturnType<
    typeof useDocumentTableHoverControls
  >["handleColumnColorChange"];
  handleTableAddRowBelow: ReturnType<typeof useDocumentTableHoverControls>["handleAddRowBelow"];
  handleTableAddColumnRight: ReturnType<
    typeof useDocumentTableHoverControls
  >["handleAddColumnRight"];
  handleTableColumnResize: ReturnType<
    typeof useDocumentTableHoverControls
  >["handleColumnResizePointerDown"];
  handleOutlineSelect: (headingId: string) => void;
  setTableMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setTableMenuPosition: React.Dispatch<
    React.SetStateAction<{ top: number; left: number } | null>
  >;
  applyEntityLink: (target: ProjectEntityLinkTarget) => void;
  setEntityActiveIndex: React.Dispatch<React.SetStateAction<number>>;
  setLinkDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
  handleConfirmLink: (url: string, text: string) => void;
  handleRemoveLinkFromDialog: () => void;
  setDeleteTarget: React.Dispatch<React.SetStateAction<DeleteTarget | null>>;
  confirmDeleteNode: (nodeId: string) => void;
};

export function DocumentEditorView({
  activeNode,
  getDocument,
  draftTags,
  draftStatus,
  titleRenameTrigger,
  draftContent,
  saveStatus,
  findOpen,
  findQuery,
  findMatchCount,
  findMatchIndex,
  outlineOpen,
  outlineItems,
  activeHeadingId,
  activeFormats,
  tableActive,
  imageDropActive,
  dropZoneProps,
  selectedImageRect,
  selectedImageFit,
  columnHover,
  rowHover,
  tableAddRow,
  tableAddColumn,
  tableHoverMenu,
  tableMenuOpen,
  tableMenuPosition,
  entitySuggestionsOpen,
  entityPosition,
  entitySuggestions,
  entityActiveIndex,
  entityLinkHover,
  linkDialogOpen,
  linkDialogInitial,
  linkTargets,
  deleteTarget,
  editorRef,
  editorPageRef,
  editorScrollRef,
  editorHistory,
  handleFormat,
  handleUndo,
  handleRedo,
  handleOpenLinkDialog,
  handleRemoveLink,
  handleOpenFind,
  handleToggleOutline,
  handleInsertTable,
  handleTableAction,
  handleFindQueryChange,
  handleFindNext,
  handleFindPrevious,
  handleCloseFind,
  handleRenameNode,
  setPendingRenameNodeId,
  setDraftTags,
  setDraftStatus,
  handleEditorChange,
  handleEditorSelectionChange,
  handleProjectEntityLinkClick,
  handleEditorKeyDown,
  refreshEntityLinkSuggestions,
  handleTableContextMenu,
  onEditorPointerDown,
  syncEditorStateFromDom,
  handleSelectedImageFitChange,
  handleSelectedImageResize,
  setTableHoverMenu,
  handleTableHoverAction,
  handleTableColumnColorChange,
  handleTableAddRowBelow,
  handleTableAddColumnRight,
  handleTableColumnResize,
  handleOutlineSelect,
  setTableMenuOpen,
  setTableMenuPosition,
  applyEntityLink,
  setEntityActiveIndex,
  setLinkDialogOpen,
  handleConfirmLink,
  handleRemoveLinkFromDialog,
  setDeleteTarget,
  confirmDeleteNode,
}: DocumentEditorViewProps) {
  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
      <div className="relative z-10 flex h-14 shrink-0 items-center border-b bg-white shadow-md">
        <DocumentEditorToolbar
          className="min-w-0 flex-1 border-b-0"
          onFormat={handleFormat}
          activeFormats={activeFormats}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={editorHistory.canUndo}
          canRedo={editorHistory.canRedo}
          onInsertLink={handleOpenLinkDialog}
          onRemoveLink={handleRemoveLink}
          onOpenFind={handleOpenFind}
          onToggleOutline={handleToggleOutline}
          outlineOpen={outlineOpen}
          onInsertTable={handleInsertTable}
          tableActive={tableActive}
          onTableAction={handleTableAction}
        />
        <DocumentSaveIndicator status={saveStatus} className="mr-4 hidden sm:flex" />
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {findOpen ? (
            <DocumentFindBar
              query={findQuery}
              onQueryChange={handleFindQueryChange}
              matchCount={findMatchCount}
              activeMatchIndex={findMatchIndex}
              onNext={handleFindNext}
              onPrevious={handleFindPrevious}
              onClose={handleCloseFind}
            />
          ) : null}
          <div ref={editorScrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <div className="mx-auto flex w-[700px] flex-col gap-4 pb-8">
              <DocumentMetadataPanel
                name={activeNode.name}
                summary={getDocument(activeNode.id)?.summary}
                tags={draftTags}
                status={draftStatus}
                createdAt={activeNode.createdAt}
                updatedAt={getDocument(activeNode.id)?.updatedAt ?? activeNode.updatedAt}
                editTitleTrigger={titleRenameTrigger}
                onSaveTitle={(name) => {
                  handleRenameNode(activeNode.id, name);
                  setPendingRenameNodeId((current) =>
                    current === activeNode.id ? null : current,
                  );
                }}
                onTagsChange={(tags) => setDraftTags(normalizeDocumentTags(tags))}
                onStatusChange={setDraftStatus}
              />
              <div
                ref={editorPageRef}
                className={cn(
                  "min-h-full rounded-lg border border-border/80 bg-white p-10 shadow-sm transition-shadow",
                  imageDropActive && "ring-2 ring-primary/30",
                )}
                {...dropZoneProps}
              >
                <DocumentRichTextEditor
                  key={activeNode.id}
                  documentId={activeNode.id}
                  html={draftContent}
                  editorRef={editorRef}
                  onChange={handleEditorChange}
                  onSelectionChange={handleEditorSelectionChange}
                  onProjectEntityLinkClick={handleProjectEntityLinkClick}
                  onKeyDown={handleEditorKeyDown}
                  onInput={refreshEntityLinkSuggestions}
                  onTableContextMenu={handleTableContextMenu}
                  onEditorPointerDown={onEditorPointerDown}
                  onImagesInserted={syncEditorStateFromDom}
                  entityLinkTargets={linkTargets}
                  className="w-full min-h-[320px]"
                />
              </div>
              <DocumentImageControls
                rect={selectedImageRect}
                fit={selectedImageFit}
                onFitChange={handleSelectedImageFitChange}
                onResizePointerDown={handleSelectedImageResize}
              />
              <DocumentTableHoverControls
                columnHover={columnHover}
                rowHover={rowHover}
                tableAddRow={tableAddRow}
                tableAddColumn={tableAddColumn}
                openMenu={tableHoverMenu}
                onOpenMenuChange={setTableHoverMenu}
                onAction={handleTableHoverAction}
                onColumnColorChange={handleTableColumnColorChange}
                onAddRowBelow={handleTableAddRowBelow}
                onAddColumnRight={handleTableAddColumnRight}
                onColumnResizePointerDown={handleTableColumnResize}
              />
              <DocumentEntityLinkPopover hover={entityLinkHover} />
            </div>
          </div>
        </div>
        {outlineOpen ? (
          <DocumentOutlinePanel
            items={outlineItems}
            activeHeadingId={activeHeadingId}
            onSelect={handleOutlineSelect}
            onClose={handleToggleOutline}
          />
        ) : null}
      </div>
      <DocumentTableCellMenu
        open={tableMenuOpen}
        position={tableMenuPosition}
        onAction={handleTableAction}
        onClose={() => {
          setTableMenuOpen(false);
          setTableMenuPosition(null);
        }}
      />
      <DocumentLinkSuggestionsMenu
        open={entitySuggestionsOpen}
        position={entityPosition}
        targets={entitySuggestions}
        activeIndex={entityActiveIndex}
        onSelect={applyEntityLink}
        onActiveIndexChange={setEntityActiveIndex}
      />
      <DocumentInsertLinkDialog
        open={linkDialogOpen}
        onOpenChange={setLinkDialogOpen}
        targets={linkTargets}
        initialUrl={linkDialogInitial.url}
        initialText={linkDialogInitial.text}
        onConfirm={handleConfirmLink}
        onRemoveLink={handleRemoveLinkFromDialog}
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
