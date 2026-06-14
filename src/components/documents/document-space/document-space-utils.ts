import type { DocumentNode, DocumentStatus } from "@/types/workspace";

export function documentMetadataMatches(
  saved: DocumentNode | undefined,
  tags: string[],
  status: DocumentStatus,
): boolean {
  if (!saved) return true;
  return (
    JSON.stringify(saved.tags ?? []) === JSON.stringify(tags) &&
    (saved.status ?? "draft") === status
  );
}
