import { DocumentEditorView } from "@/components/documents/document-space/DocumentEditorView";
import { DocumentFolderView } from "@/components/documents/document-space/DocumentFolderView";
import {
  useDocumentSpaceView,
  type DocumentSpaceViewProps,
} from "@/hooks/document-space/use-document-space-view";

export type { DocumentSpaceViewProps };

export function DocumentSpaceView(props: DocumentSpaceViewProps) {
  const { editorViewProps, folderViewProps } = useDocumentSpaceView(props);

  if (editorViewProps) {
    return <DocumentEditorView {...editorViewProps} />;
  }

  return <DocumentFolderView {...folderViewProps} />;
}
