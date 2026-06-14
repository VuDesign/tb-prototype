import { useEffect, useState, type ReactNode } from "react";
import { LayoutGrid } from "lucide-react";

import { SpaceNavIcon } from "@/components/spaces/SpaceNavIcon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CONTEXT_ACCESS_PRESET_LABELS,
  PROJECT_CONTEXT_SCOPE,
  SPACE_CONTEXT_LEVELS,
  SPACE_CONTEXT_LEVEL_LABELS,
  buildAllFullContextGrants,
  getContextAccessPreset,
  getContextScopeLevel,
  setContextScopeLevel,
  type ContextAccessPreset,
} from "@/lib/space-context-access";
import { cn } from "@/lib/utils";
import type { Space, SpaceContextGrant, SpaceContextLevel, SpaceContextScope } from "@/types/workspace";

type SpaceContextAccessFieldsProps = {
  existingSpaces: Space[];
  shareWith: SpaceContextGrant[];
  readFrom: SpaceContextGrant[];
  onShareWithChange: (grants: SpaceContextGrant[]) => void;
  onReadFromChange: (grants: SpaceContextGrant[]) => void;
  disabled?: boolean;
};

const CONTEXT_ACCESS_PRESETS: ContextAccessPreset[] = ["none", "all", "custom"];

type ScopeOptionProps = {
  label: string;
  description?: string;
  level: SpaceContextLevel;
  disabled?: boolean;
  onLevelChange: (level: SpaceContextLevel) => void;
  leading?: ReactNode;
};

function ScopeOption({
  label,
  description,
  level,
  disabled,
  onLevelChange,
  leading,
}: ScopeOptionProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 rounded-[8px] border border-border bg-muted/30 px-3 py-2",
        disabled && "opacity-50",
      )}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2">
        {leading ? <span className="shrink-0 text-muted-foreground">{leading}</span> : null}
        <span className="min-w-0">
          <span className="block text-sm font-medium leading-tight">{label}</span>
          {description ? (
            <span className="block text-xs text-muted-foreground">{description}</span>
          ) : null}
        </span>
      </span>
      <Select
        value={level}
        onValueChange={(value) => onLevelChange(value as SpaceContextLevel)}
        disabled={disabled}
      >
        <SelectTrigger
          className="h-8 w-[7.25rem] shrink-0 border-input bg-background text-sm"
          aria-label={`${label} access level`}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SPACE_CONTEXT_LEVELS.map((option) => (
            <SelectItem key={option} value={option}>
              {SPACE_CONTEXT_LEVEL_LABELS[option]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function ContextAccessScopeList({
  existingSpaces,
  grants,
  onChange,
  disabled,
}: {
  existingSpaces: Space[];
  grants: SpaceContextGrant[];
  onChange: (grants: SpaceContextGrant[]) => void;
  disabled?: boolean;
}) {
  const setLevel = (scope: SpaceContextScope, level: SpaceContextLevel) => {
    onChange(setContextScopeLevel(grants, scope, level));
  };

  return (
    <div className="space-y-1.5">
      <ScopeOption
        label="Project"
        description="Project-wide context shared across spaces"
        level={getContextScopeLevel(grants, PROJECT_CONTEXT_SCOPE)}
        disabled={disabled}
        onLevelChange={(level) => setLevel(PROJECT_CONTEXT_SCOPE, level)}
        leading={<LayoutGrid className="size-4" />}
      />
      {existingSpaces.map((space) => (
        <ScopeOption
          key={space.id}
          label={space.name}
          description={space.isDefault ? "Default space" : undefined}
          level={getContextScopeLevel(grants, space.id)}
          disabled={disabled}
          onLevelChange={(level) => setLevel(space.id, level)}
          leading={<SpaceNavIcon space={space} variant="nav" />}
        />
      ))}
      {existingSpaces.length === 0 ? (
        <p className="px-1 text-xs text-muted-foreground">
          No other spaces in this project yet. Project is the only scope available.
        </p>
      ) : null}
    </div>
  );
}

function ContextAccessCard({
  title,
  hint,
  existingSpaces,
  grants,
  onChange,
  disabled,
}: {
  title: string;
  hint: string;
  existingSpaces: Space[];
  grants: SpaceContextGrant[];
  onChange: (grants: SpaceContextGrant[]) => void;
  disabled?: boolean;
}) {
  const derivedPreset = getContextAccessPreset(grants, existingSpaces);
  const [preset, setPreset] = useState<ContextAccessPreset>(derivedPreset);

  useEffect(() => {
    setPreset(derivedPreset);
  }, [derivedPreset]);

  const handlePresetChange = (value: ContextAccessPreset) => {
    setPreset(value);
    if (value === "none") {
      onChange([]);
      return;
    }
    if (value === "all") {
      onChange(buildAllFullContextGrants(existingSpaces));
    }
  };

  return (
    <div className="rounded-[8px] border border-border bg-card">
      <div className="flex flex-col gap-3 p-4">
        <div className="space-y-1">
          <p className="text-sm font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        <Select
          value={preset}
          onValueChange={(value) => handlePresetChange(value as ContextAccessPreset)}
          disabled={disabled}
        >
          <SelectTrigger className="h-9 w-full bg-background" aria-label={`${title} access`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CONTEXT_ACCESS_PRESETS.map((option) => (
              <SelectItem key={option} value={option}>
                {CONTEXT_ACCESS_PRESET_LABELS[option]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {preset === "custom" ? (
        <div className="border-t border-border px-4 pb-4 pt-3">
          <ContextAccessScopeList
            existingSpaces={existingSpaces}
            grants={grants}
            onChange={onChange}
            disabled={disabled}
          />
        </div>
      ) : null}
    </div>
  );
}

export function SpaceContextAccessFields({
  existingSpaces,
  shareWith,
  readFrom,
  onShareWithChange,
  onReadFromChange,
  disabled,
}: SpaceContextAccessFieldsProps) {
  return (
    <div className="space-y-4">
      <ContextAccessCard
        title="Read context from"
        hint="How much context the new space can use from each scope."
        existingSpaces={existingSpaces}
        grants={readFrom}
        onChange={onReadFromChange}
        disabled={disabled}
      />
      <ContextAccessCard
        title="Share this space's context with"
        hint="How much context from the new space each scope can use."
        existingSpaces={existingSpaces}
        grants={shareWith}
        onChange={onShareWithChange}
        disabled={disabled}
      />
    </div>
  );
}
