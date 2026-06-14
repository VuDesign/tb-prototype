import type {
  Space,
  SpaceContextAccess,
  SpaceContextGrant,
  SpaceContextLevel,
  SpaceContextScope,
} from "@/types/workspace";

export const PROJECT_CONTEXT_SCOPE = "project" as const;

export const SPACE_CONTEXT_LEVELS: SpaceContextLevel[] = ["none", "summary", "full"];

export const SPACE_CONTEXT_LEVEL_LABELS: Record<SpaceContextLevel, string> = {
  none: "None",
  summary: "Summary",
  full: "Full",
};

export function isProjectContextScope(scope: SpaceContextScope): boolean {
  return scope === PROJECT_CONTEXT_SCOPE;
}

export function getContextScopeLabel(scope: SpaceContextScope, spaces: Space[]): string {
  if (isProjectContextScope(scope)) return "Project";
  return spaces.find((s) => s.id === scope)?.name ?? "Space";
}

export function getContextScopeLevel(
  grants: SpaceContextGrant[],
  scope: SpaceContextScope,
): SpaceContextLevel {
  return grants.find((g) => g.scope === scope)?.level ?? "none";
}

export function setContextScopeLevel(
  grants: SpaceContextGrant[],
  scope: SpaceContextScope,
  level: SpaceContextLevel,
): SpaceContextGrant[] {
  const without = grants.filter((g) => g.scope !== scope);
  if (level === "none") return without;
  return [...without, { scope, level }];
}

/** Accepts persisted grants or legacy scope id arrays from older sessions. */
export function normalizeContextAccess(
  access?: SpaceContextAccess | { shareWith?: unknown; readFrom?: unknown },
): SpaceContextAccess | undefined {
  if (!access) return undefined;

  const normalizeList = (value: unknown): SpaceContextGrant[] => {
    if (!Array.isArray(value) || value.length === 0) return [];
    if (typeof value[0] === "string") {
      return (value as SpaceContextScope[]).map((scope) => ({
        scope,
        level: "full" as const,
      }));
    }
    return value as SpaceContextGrant[];
  };

  const shareWith = normalizeList(access.shareWith);
  const readFrom = normalizeList(access.readFrom);
  if (shareWith.length === 0 && readFrom.length === 0) return undefined;
  return { shareWith, readFrom };
}

export function hasContextAccess(access?: SpaceContextAccess): boolean {
  if (!access) return false;
  return access.shareWith.length > 0 || access.readFrom.length > 0;
}

export type ContextAccessPreset = "none" | "all" | "custom";

export const CONTEXT_ACCESS_PRESET_LABELS: Record<ContextAccessPreset, string> = {
  none: "None",
  all: "All",
  custom: "Custom",
};

export function getContextAccessScopes(spaces: Space[]): SpaceContextScope[] {
  return [PROJECT_CONTEXT_SCOPE, ...spaces.map((s) => s.id)];
}

export function buildAllFullContextGrants(spaces: Space[]): SpaceContextGrant[] {
  return getContextAccessScopes(spaces).map((scope) => ({
    scope,
    level: "full" as const,
  }));
}

export function isNoneContextGrants(
  grants: SpaceContextGrant[],
  spaces: Space[],
): boolean {
  return getContextAccessScopes(spaces).every(
    (scope) => getContextScopeLevel(grants, scope) === "none",
  );
}

export function isAllFullContextGrants(
  grants: SpaceContextGrant[],
  spaces: Space[],
): boolean {
  return getContextAccessScopes(spaces).every(
    (scope) => getContextScopeLevel(grants, scope) === "full",
  );
}

export function getContextAccessPreset(
  grants: SpaceContextGrant[],
  spaces: Space[],
): ContextAccessPreset {
  if (isNoneContextGrants(grants, spaces)) return "none";
  if (isAllFullContextGrants(grants, spaces)) return "all";
  return "custom";
}
