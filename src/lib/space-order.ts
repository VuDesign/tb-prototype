import type { Space } from "@/types/workspace";

export type SpaceDropPosition = "before" | "after";

function moveItemToIndex(ids: string[], activeId: string, insertIndex: number): string[] {
  const fromIndex = ids.indexOf(activeId);
  if (fromIndex < 0) return ids;

  const boundedIndex = Math.max(0, Math.min(insertIndex, ids.length));
  const next = [...ids];
  const [removed] = next.splice(fromIndex, 1);
  const adjustedIndex = fromIndex < boundedIndex ? boundedIndex - 1 : boundedIndex;
  next.splice(adjustedIndex, 0, removed);
  return next;
}

/** Reorder spaces within a project while preserving slots of other projects in the array. */
export function reorderSpacesForProject(
  spaces: Space[],
  projectId: string,
  draggedSpaceId: string,
  targetSpaceId: string,
  position: SpaceDropPosition,
): Space[] {
  const projectSpaces = spaces.filter((space) => space.projectId === projectId);
  const projectSpaceIds = projectSpaces.map((space) => space.id);
  const targetIndex = projectSpaceIds.indexOf(targetSpaceId);
  if (targetIndex < 0) return spaces;

  const insertIndex = position === "before" ? targetIndex : targetIndex + 1;
  const reorderedIds = moveItemToIndex(projectSpaceIds, draggedSpaceId, insertIndex);
  const byId = new Map(projectSpaces.map((space) => [space.id, space]));

  let reorderIndex = 0;
  return spaces.map((space) => {
    if (space.projectId !== projectId) return space;
    return byId.get(reorderedIds[reorderIndex++]) ?? space;
  });
}
