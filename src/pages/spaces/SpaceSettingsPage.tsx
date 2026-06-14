import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

import { SpaceContextAccessFields } from "@/components/spaces/SpaceContextAccessFields";
import { SpaceIconPicker } from "@/components/spaces/SpaceIconPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { useAppChrome } from "@/hooks/use-app-chrome";
import { projectOverviewPath, spacePath, spaceSettingsPath } from "@/lib/onboarding-routes";
import { hasContextAccess, normalizeContextAccess } from "@/lib/space-context-access";
import {
  DEFAULT_SPACE_COLOR,
  DEFAULT_SPACE_ICON,
  SPACE_COLOR_IDS,
  SPACE_COLOR_STYLES,
  type SpaceIconColorId,
  type SpaceIconId,
} from "@/lib/space-appearance";
import {
  DEFAULT_SPACE_SETTINGS_SECTION,
  SPACE_SETTINGS_DANGER_SECTION,
  SPACE_SETTINGS_SECTIONS,
  isSpaceSettingsSection,
  type SpaceSettingsSection,
} from "@/lib/space-settings-nav";
import { getSpaceTypeOption, resolveSpaceType } from "@/lib/space-types";
import { cn } from "@/lib/utils";
import type { SpaceContextGrant } from "@/types/workspace";

export default function SpaceSettingsPage() {
  const navigate = useNavigate();
  const { projectId, spaceId, section: sectionParam } = useParams<{
    projectId: string;
    spaceId: string;
    section: string;
  }>();
  const { getProject, getSpace, getSpacesForProject, updateSpace, deleteSpace } = useWorkspace();

  const project = projectId ? getProject(projectId) : undefined;
  const space = spaceId ? getSpace(spaceId) : undefined;
  const section: SpaceSettingsSection = isSpaceSettingsSection(sectionParam ?? "")
    ? (sectionParam as SpaceSettingsSection)
    : DEFAULT_SPACE_SETTINGS_SECTION;

  const siblingSpaces = useMemo(
    () =>
      projectId && spaceId
        ? getSpacesForProject(projectId).filter((s) => s.id !== spaceId)
        : [],
    [getSpacesForProject, projectId, spaceId],
  );

  const [name, setName] = useState(space?.name ?? "");
  const [iconId, setIconId] = useState<SpaceIconId>(
    (space?.icon as SpaceIconId) ?? DEFAULT_SPACE_ICON,
  );
  const [colorId, setColorId] = useState<SpaceIconColorId>(
    (space?.color as SpaceIconColorId) ?? DEFAULT_SPACE_COLOR,
  );
  const [shareWith, setShareWith] = useState<SpaceContextGrant[]>([]);
  const [readFrom, setReadFrom] = useState<SpaceContextGrant[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteConfirmName, setDeleteConfirmName] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!space) return;
    const access = normalizeContextAccess(space.contextAccess);
    setName(space.name);
    setIconId((space.icon as SpaceIconId) ?? DEFAULT_SPACE_ICON);
    setColorId((space.color as SpaceIconColorId) ?? DEFAULT_SPACE_COLOR);
    setShareWith(access?.shareWith ?? []);
    setReadFrom(access?.readFrom ?? []);
    setError(null);
    setIsSubmitting(false);
    setIsDeleting(false);
    setDeleteConfirmName("");
  }, [space]);

  const headerContent = useMemo(() => {
    if (!projectId || !spaceId || !space) return null;
    const displayName = name.trim() || space.name;
    return (
      <div className="flex min-w-0 items-center gap-2">
        <Button asChild variant="ghost" size="icon" className="shrink-0">
          <Link to={spacePath(projectId, spaceId)} aria-label="Back to space">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div className="flex min-w-0 items-baseline gap-2 overflow-hidden">
          <h1 className="truncate text-base font-semibold tracking-tight">{displayName}</h1>
          <span className="shrink-0 text-sm text-muted-foreground">Space settings</span>
        </div>
      </div>
    );
  }, [name, projectId, space, spaceId]);

  const chromeEnabled = Boolean(
    project && space && projectId && spaceId && space.projectId === projectId,
  );

  useAppChrome({
    headerContent,
    mainVariant: "default",
    enabled: chromeEnabled,
  });

  if (!project || !space || !projectId || !spaceId || space.projectId !== projectId) {
    return null;
  }

  if (!isSpaceSettingsSection(sectionParam ?? "")) {
    return (
      <Navigate
        to={spaceSettingsPath(projectId, spaceId, DEFAULT_SPACE_SETTINGS_SECTION)}
        replace
      />
    );
  }

  const spaceType = resolveSpaceType(space.type);
  const typeOption = getSpaceTypeOption(spaceType);
  const trimmedName = name.trim();
  const nameTaken =
    trimmedName.length > 0 &&
    siblingSpaces.some((s) => s.name.trim().toLowerCase() === trimmedName.toLowerCase());
  const canSave = trimmedName.length > 0 && !nameTaken && !isSubmitting;
  const isDangerSection = section === "danger";
  const deleteNameMatches =
    deleteConfirmName.trim().toLowerCase() === space.name.trim().toLowerCase();
  const canDeleteSpace = !space.isDefault && deleteNameMatches && !isDeleting;

  const handleDeleteSpace = () => {
    if (!canDeleteSpace) return;
    setIsDeleting(true);
    setError(null);
    const deletedName = space.name;
    try {
      const fallback = siblingSpaces[0];
      deleteSpace(space.id);
      toast.success(`“${deletedName}” was deleted.`);
      navigate(
        fallback ? spacePath(projectId, fallback.id) : projectOverviewPath(projectId),
        { replace: true },
      );
    } catch {
      const message = "Could not delete this space. Please try again.";
      toast.error(message);
      setError(message);
      setIsDeleting(false);
    }
  };

  const handleSave = async () => {
    if (!canSave) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const contextAccess = { shareWith, readFrom };
      await updateSpace(space.id, {
        name: trimmedName,
        icon: iconId,
        color: colorId,
        contextAccess: hasContextAccess(contextAccess)
          ? contextAccess
          : { shareWith: [], readFrom: [] },
      });
      setIsSubmitting(false);
    } catch {
      setError("Could not save space settings. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col gap-6">
      <div className="flex min-h-0 flex-1 gap-6">
        <nav
          className="flex h-full min-h-0 w-52 shrink-0 flex-col"
          aria-label="Space settings sections"
        >
          <div className="flex flex-col gap-1">
            {SPACE_SETTINGS_SECTIONS.map((item) => {
              const active = section === item.id;
              return (
                <Link
                  key={item.id}
                  to={spaceSettingsPath(projectId, spaceId, item.id)}
                  className={cn(
                    "rounded-input px-3 py-2.5 text-left transition-colors",
                    active
                      ? "border border-primary/30 bg-white text-foreground shadow-sm"
                      : "border border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <span
                    className={cn(
                      "block text-sm font-medium",
                      active && "text-primary",
                    )}
                  >
                    {item.label}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {item.description}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="mt-auto flex flex-col gap-1">
            {(() => {
              const item = SPACE_SETTINGS_DANGER_SECTION;
              const active = section === item.id;
              return (
                <Link
                  to={spaceSettingsPath(projectId, spaceId, item.id)}
                  className={cn(
                    "rounded-input px-3 py-2.5 text-left transition-colors",
                    active
                      ? "border border-destructive/30 bg-white text-foreground shadow-sm"
                      : "border border-transparent text-muted-foreground hover:bg-destructive/5 hover:text-foreground",
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <span
                    className={cn(
                      "block text-sm font-medium",
                      active ? "text-destructive" : "text-destructive/90",
                    )}
                  >
                    {item.label}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {item.description}
                  </span>
                </Link>
              );
            })()}
          </div>
        </nav>

        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-input border border-border bg-white shadow-sm">
          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            <div className="space-y-5">
            {section === "danger" ? (
              <>
                <div>
                  <h2 className="text-sm font-medium text-destructive">Danger zone</h2>
                  <p className="text-xs text-muted-foreground">
                    Deleting this space removes all canvases, chats, threads, and documents
                    inside it. This cannot be undone.
                  </p>
                </div>

                {space.isDefault ? (
                  <p className="w-full text-sm text-muted-foreground">
                    The default space for a project cannot be deleted.
                  </p>
                ) : (
                  <div className="w-full space-y-4 rounded-input border border-destructive/30 bg-destructive/5 p-4">
                    <p className="text-sm text-foreground">
                      Type <span className="font-semibold">{space.name}</span> to confirm
                      deletion.
                    </p>
                    <div className="space-y-2">
                      <Label htmlFor="space-delete-confirm">Space name</Label>
                      <Input
                        id="space-delete-confirm"
                        value={deleteConfirmName}
                        onChange={(e) => setDeleteConfirmName(e.target.value)}
                        placeholder={space.name}
                        disabled={isDeleting}
                        autoComplete="off"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={!canDeleteSpace}
                      onClick={handleDeleteSpace}
                    >
                      {isDeleting ? "Deleting…" : "Delete this space"}
                    </Button>
                  </div>
                )}
              </>
            ) : section === "general" ? (
              <>
                <div>
                  <h2 className="text-sm font-medium text-muted-foreground">General</h2>
                  <p className="text-xs text-muted-foreground">
                    Name and appearance for this space in the sidebar and header.
                  </p>
                </div>

                <div className="w-full max-w-md space-y-2">
                  <Label>Type</Label>
                  <div className="rounded-input border border-border bg-muted/30 px-3 py-2">
                    <p className="text-sm font-medium">{typeOption.label}</p>
                    <p className="text-xs text-muted-foreground">{typeOption.description}</p>
                  </div>
                </div>

                <div className="w-full max-w-md space-y-2">
                  <Label htmlFor="space-settings-name">Name</Label>
                  <Input
                    id="space-settings-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={isSubmitting}
                  />
                  {nameTaken ? (
                    <p className="text-xs text-destructive">
                      Another space in this project already uses this name.
                    </p>
                  ) : null}
                </div>

                <div className="w-full max-w-md space-y-2">
                  <Label>Icon</Label>
                  <SpaceIconPicker
                    value={iconId}
                    onChange={setIconId}
                    disabled={isSubmitting}
                    className="max-w-sm"
                  />
                </div>

                <div className="w-full max-w-md space-y-2">
                  <Label>Color</Label>
                  <div className="grid w-full max-w-md grid-cols-8 gap-1.5">
                    {SPACE_COLOR_IDS.map((id) => {
                      const selected = colorId === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-label={`Color ${id}`}
                          aria-pressed={selected}
                          disabled={isSubmitting}
                          onClick={() => setColorId(id)}
                          className={cn(
                            "h-9 w-full rounded-input border transition-colors",
                            SPACE_COLOR_STYLES[id].swatch,
                            selected
                              ? "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background"
                              : "border-transparent hover:opacity-80",
                          )}
                        />
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <h2 className="text-sm font-medium text-muted-foreground">Context</h2>
                  <p className="text-xs text-muted-foreground">
                    Control what this space can read from and share with other scopes.
                  </p>
                </div>
                <SpaceContextAccessFields
                  existingSpaces={siblingSpaces}
                  shareWith={shareWith}
                  readFrom={readFrom}
                  onShareWithChange={setShareWith}
                  onReadFromChange={setReadFrom}
                  disabled={isSubmitting}
                />
              </>
            )}

            {error ? <p className="text-sm text-destructive">{error}</p> : null}
            </div>
          </div>

          <footer className="flex h-14 shrink-0 items-center justify-between gap-2 border-t border-border bg-white px-6">
            <Button asChild variant="outline" disabled={isSubmitting || isDeleting}>
              <Link to={spacePath(projectId, spaceId)}>Cancel</Link>
            </Button>
            {isDangerSection ? null : (
              <Button type="button" disabled={!canSave} onClick={() => void handleSave()}>
                {isSubmitting ? "Saving…" : "Save changes"}
              </Button>
            )}
          </footer>
        </div>
      </div>
    </div>
  );
}
