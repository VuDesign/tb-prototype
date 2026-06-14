import {
  DEFAULT_SPACE_COLOR,
  DEFAULT_SPACE_ICON,
  type SpaceIconColorId,
  type SpaceIconId,
} from "@/lib/space-appearance";
import { DEFAULT_SPACE_TYPE } from "@/lib/space-types";
import { hasContextAccess } from "@/lib/space-context-access";
import type {
  CreateSpaceInput,
  ProjectType,
  Space,
  SpaceContextAccess,
  SpaceType,
  UpdateSpaceInput,
} from "@/types/workspace";

export const DEFAULT_SPACE_NAME = "General";

const BOOK_STORY_SPACES = ["Exploration", "Refinement", "Components", "Final"] as const;

function nowIso(): string {
  return new Date().toISOString();
}

function createSpace(
  projectId: string,
  name: string,
  isDefault: boolean,
  options?: {
    type?: SpaceType;
    icon?: SpaceIconId;
    color?: SpaceIconColorId;
    description?: string;
    contextAccess?: CreateSpaceInput["contextAccess"];
  },
): Space {
  const timestamp = nowIso();
  const description = options?.description?.trim();
  return {
    id: crypto.randomUUID(),
    projectId,
    name,
    isDefault,
    type: options?.type ?? DEFAULT_SPACE_TYPE,
    icon: options?.icon ?? DEFAULT_SPACE_ICON,
    color: options?.color ?? DEFAULT_SPACE_COLOR,
    ...(description ? { description } : {}),
    ...(hasContextAccess(options?.contextAccess)
      ? { contextAccess: options?.contextAccess }
      : {}),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createDefaultSpace(projectId: string): Space {
  return createSpace(projectId, DEFAULT_SPACE_NAME, true);
}

/** Initial spaces for a new project — book projects get a full pipeline of spaces. */
export function createInitialSpacesForProject(projectId: string, projectType: ProjectType): Space[] {
  if (projectType === "book_story") {
    return BOOK_STORY_SPACES.map((name, index) => createSpace(projectId, name, index === 0));
  }
  return [createDefaultSpace(projectId)];
}

/** Adds a new non-default space to an existing project. */
export function createSpaceForProject(
  projectId: string,
  input: CreateSpaceInput,
): Space {
  return createSpace(projectId, input.name.trim(), false, {
    type: input.type,
    icon: input.icon as SpaceIconId,
    color: input.color as SpaceIconColorId,
    description: input.description,
    contextAccess: input.contextAccess,
  });
}

export function updateSpaceRecord(space: Space, input: UpdateSpaceInput): Space {
  const timestamp = nowIso();
  const description = input.description?.trim();
  const next: Space = {
    ...space,
    name: input.name.trim(),
    icon: input.icon as SpaceIconId,
    color: input.color as SpaceIconColorId,
    updatedAt: timestamp,
  };

  if (input.description !== undefined) {
    if (description) {
      next.description = description;
    } else {
      delete next.description;
    }
  }

  if (input.contextAccess !== undefined) {
    applyContextAccess(next, input.contextAccess);
  }

  return next;
}

function applyContextAccess(space: Space, access: SpaceContextAccess): void {
  if (hasContextAccess(access)) {
    space.contextAccess = access;
    return;
  }
  delete space.contextAccess;
}
