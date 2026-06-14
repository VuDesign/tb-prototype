import type { SpaceIconId } from "@/lib/space-appearance";

export const SPACE_TYPES = ["thread", "document", "component"] as const;

export type SpaceType = (typeof SPACE_TYPES)[number];

export const DEFAULT_SPACE_TYPE: SpaceType = "thread";

export type SpaceTypeOption = {
  id: SpaceType;
  label: string;
  description: string;
  suggestedIcon: SpaceIconId;
};

export const SPACE_TYPE_OPTIONS: SpaceTypeOption[] = [
  {
    id: "thread",
    label: "Thread",
    description: "Canvas chats and branching threads",
    suggestedIcon: "layout-grid",
  },
  {
    id: "document",
    label: "Document",
    description: "Long-form writing and notes",
    suggestedIcon: "file-text",
  },
  {
    id: "component",
    label: "Component",
    description: "Reusable building blocks and parts",
    suggestedIcon: "box",
  },
];

export function resolveSpaceType(type?: string | null): SpaceType {
  if (type && SPACE_TYPES.includes(type as SpaceType)) {
    return type as SpaceType;
  }
  return DEFAULT_SPACE_TYPE;
}

export function getSpaceTypeOption(type: SpaceType): SpaceTypeOption {
  return SPACE_TYPE_OPTIONS.find((o) => o.id === type) ?? SPACE_TYPE_OPTIONS[0];
}
