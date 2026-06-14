import { useEffect, useMemo, useState } from "react";
import { Link2, Search, Waypoints } from "lucide-react";

import { DocumentLinkSuggestionsList } from "@/components/documents/DocumentLinkSuggestionsList";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { normalizeExternalUrl } from "@/lib/document-links";
import {
  filterProjectEntityLinkTargets,
  formatProjectEntitySuggestionLabel,
  isInternalProjectLink,
  type ProjectEntityLinkTarget,
} from "@/lib/project-entity-links";
import { cn } from "@/lib/utils";

type LinkMode = "external" | "project";

type DocumentInsertLinkDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targets: ProjectEntityLinkTarget[];
  initialUrl?: string;
  initialText?: string;
  onConfirm: (url: string, text: string) => void;
  onRemoveLink?: () => void;
};

export function DocumentInsertLinkDialog({
  open,
  onOpenChange,
  targets,
  initialUrl = "",
  initialText = "",
  onConfirm,
  onRemoveLink,
}: DocumentInsertLinkDialogProps) {
  const initialMode: LinkMode = isInternalProjectLink(initialUrl) ? "project" : "external";
  const [mode, setMode] = useState<LinkMode>(initialMode);
  const [text, setText] = useState(initialText);
  const [externalUrl, setExternalUrl] = useState(
    initialMode === "external" ? initialUrl : "",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(
    initialMode === "project"
      ? (targets.find((target) => target.href === initialUrl)?.id ?? null)
      : null,
  );

  useEffect(() => {
    if (!open) return;
    const nextMode: LinkMode = isInternalProjectLink(initialUrl) ? "project" : "external";
    setMode(nextMode);
    setText(initialText);
    setExternalUrl(nextMode === "external" ? initialUrl : "");
    setSearchQuery(nextMode === "project" ? initialText : "");
    setActiveSuggestionIndex(0);
    setSelectedTargetId(
      nextMode === "project"
        ? (targets.find((target) => target.href === initialUrl)?.id ?? null)
        : null,
    );
  }, [initialText, initialUrl, open, targets]);

  const filteredTargets = useMemo(
    () =>
      searchQuery.trim()
        ? filterProjectEntityLinkTargets(targets, searchQuery, 20)
        : targets.slice(0, 20),
    [searchQuery, targets],
  );

  useEffect(() => {
    setActiveSuggestionIndex(0);
  }, [searchQuery]);

  const selectedTarget = selectedTargetId
    ? targets.find((target) => target.id === selectedTargetId)
    : undefined;

  const canSubmit =
    mode === "external"
      ? Boolean(normalizeExternalUrl(externalUrl))
      : Boolean(selectedTarget);

  const canRemoveLink = Boolean(
    onRemoveLink &&
      (isInternalProjectLink(initialUrl) || Boolean(normalizeExternalUrl(initialUrl))),
  );

  const handleSelectTarget = (target: ProjectEntityLinkTarget) => {
    setSelectedTargetId(target.id);
    if (!text.trim()) {
      setText(target.name);
    }
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    const url =
      mode === "external"
        ? normalizeExternalUrl(externalUrl)
        : (selectedTarget?.href ?? "");
    if (!url) return;
    onConfirm(url, text.trim() || selectedTarget?.name || url);
    onOpenChange(false);
  };

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (filteredTargets.length === 0) {
      if (event.key === "Enter") {
        event.preventDefault();
        handleSubmit();
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveSuggestionIndex((current) => (current + 1) % filteredTargets.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveSuggestionIndex(
        (current) => (current - 1 + filteredTargets.length) % filteredTargets.length,
      );
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      const target = filteredTargets[activeSuggestionIndex];
      if (target) {
        handleSelectTarget(target);
        onConfirm(target.href, text.trim() || target.name);
        onOpenChange(false);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md gap-0 p-0">
        <DialogHeader className="space-y-1.5 border-b px-6 py-4">
          <DialogTitle>Insert link</DialogTitle>
          <DialogDescription>
            Link to an external URL or an existing document, space, or component in this
            project.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 py-4">
          <div className="space-y-2">
            <Label htmlFor="link-text">Display text</Label>
            <Input
              id="link-text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Text shown in the document"
            />
          </div>

          <div className="flex gap-1 rounded-md border border-border p-0.5">
            <button
              type="button"
              onClick={() => setMode("external")}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-[6px] px-3 py-2 text-sm transition-colors",
                mode === "external"
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Link2 className="size-4" />
              External URL
            </button>
            <button
              type="button"
              onClick={() => setMode("project")}
              className={cn(
                "flex flex-1 items-center justify-center gap-2 rounded-[6px] px-3 py-2 text-sm transition-colors",
                mode === "project"
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Waypoints className="size-4" />
              In project
            </button>
          </div>

          {mode === "external" ? (
            <div className="space-y-2">
              <Label htmlFor="external-url">URL</Label>
              <Input
                id="external-url"
                value={externalUrl}
                onChange={(event) => setExternalUrl(event.target.value)}
                placeholder="https://example.com"
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleSubmit();
                  }
                }}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="document-search">Search project entities</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  id="document-search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder='Type @entity or search "gen" for General…'
                  className="pl-9"
                  onKeyDown={handleSearchKeyDown}
                />
              </div>
              <div className="max-h-56 overflow-y-auto rounded-md border border-border p-1">
                <DocumentLinkSuggestionsList
                  targets={filteredTargets}
                  activeIndex={activeSuggestionIndex}
                  onSelect={handleSelectTarget}
                  onActiveIndexChange={setActiveSuggestionIndex}
                  emptyMessage={
                    searchQuery.trim()
                      ? "No matching entities in this project."
                      : "Start typing to see suggestions."
                  }
                />
              </div>
              {selectedTarget ? (
                <p className="text-xs text-muted-foreground">
                  Selected: {formatProjectEntitySuggestionLabel(selectedTarget)}
                </p>
              ) : null}
            </div>
          )}
        </div>

        <DialogFooter className="border-t px-6 py-4 sm:justify-between">
          {canRemoveLink ? (
            <Button type="button" variant="destructive" onClick={onRemoveLink}>
              Remove link
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSubmit} disabled={!canSubmit}>
              Insert link
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
