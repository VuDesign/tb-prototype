import { useEffect, useState, type FormEvent } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { FormStepProgressBar } from "@/components/ui/form-step-indicator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SpaceContextAccessFields } from "@/components/spaces/SpaceContextAccessFields";
import { SpaceIconPicker } from "@/components/spaces/SpaceIconPicker";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { hasContextAccess } from "@/lib/space-context-access";
import {
  DEFAULT_SPACE_COLOR,
  DEFAULT_SPACE_ICON,
  SPACE_COLOR_IDS,
  SPACE_COLOR_STYLES,
  suggestSpaceName,
} from "@/lib/space-appearance";
import type { SpaceIconColorId, SpaceIconId } from "@/lib/space-appearance";
import {
  DEFAULT_SPACE_TYPE,
  SPACE_TYPE_OPTIONS,
  type SpaceType,
} from "@/lib/space-types";
import { cn } from "@/lib/utils";
import type { Space, SpaceContextGrant } from "@/types/workspace";

const SPACE_FORM_STEPS = [
  { id: 1, label: "General" },
  { id: 2, label: "Context" },
] as const;

type FormStep = 1 | 2;

type CreateSpaceDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  existingSpaces: Space[];
  onCreated: (space: Space) => void;
};

export function CreateSpaceDialog({
  open,
  onOpenChange,
  projectId,
  existingSpaces,
  onCreated,
}: CreateSpaceDialogProps) {
  const { createSpace } = useWorkspace();
  const [step, setStep] = useState<FormStep>(1);
  const [name, setName] = useState("");
  const [spaceType, setSpaceType] = useState<SpaceType>(DEFAULT_SPACE_TYPE);
  const [iconId, setIconId] = useState<SpaceIconId>(DEFAULT_SPACE_ICON);
  const [colorId, setColorId] = useState<SpaceIconColorId>(DEFAULT_SPACE_COLOR);
  const [shareWith, setShareWith] = useState<SpaceContextGrant[]>([]);
  const [readFrom, setReadFrom] = useState<SpaceContextGrant[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setName(suggestSpaceName(existingSpaces));
    setSpaceType(DEFAULT_SPACE_TYPE);
    setIconId(SPACE_TYPE_OPTIONS[0].suggestedIcon);
    setColorId(DEFAULT_SPACE_COLOR);
    setShareWith([]);
    setReadFrom([]);
    setError(null);
    setIsSubmitting(false);
  }, [open, existingSpaces]);

  const trimmedName = name.trim();
  const nameTaken =
    trimmedName.length > 0 &&
    existingSpaces.some((s) => s.name.trim().toLowerCase() === trimmedName.toLowerCase());

  const canContinueStep1 = trimmedName.length > 0 && !nameTaken && !isSubmitting;

  const handleTypeChange = (type: SpaceType) => {
    setSpaceType(type);
    const option = SPACE_TYPE_OPTIONS.find((o) => o.id === type);
    if (option) setIconId(option.suggestedIcon);
  };

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (step === 1) {
      if (!canContinueStep1) return;
      setError(null);
      setStep(2);
      return;
    }
    void handleSubmit();
  };

  const handleSubmit = async () => {
    if (!trimmedName || nameTaken || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);
    try {
      const contextAccess = { shareWith, readFrom };
      const space = await createSpace(projectId, {
        name: trimmedName,
        type: spaceType,
        icon: iconId,
        color: colorId,
        ...(hasContextAccess(contextAccess) ? { contextAccess } : {}),
      });
      onOpenChange(false);
      onCreated(space);
    } catch {
      setError("Could not create space. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-full w-full max-w-none flex-col gap-0 overflow-hidden p-0 sm:w-[600px] sm:max-w-[600px] [&>button]:hidden"
      >
        <SheetHeader className="flex w-full flex-col space-y-0 border-b p-0 text-left">
          <div className="flex h-14 w-full shrink-0 items-center gap-3 px-6">
            <SheetTitle className="min-w-0 flex-1">New space</SheetTitle>
            <SheetClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 shrink-0"
                aria-label="Close"
              >
                <X className="size-4" />
              </Button>
            </SheetClose>
          </div>
          <FormStepProgressBar
            steps={[...SPACE_FORM_STEPS]}
            currentStep={step}
            className="rounded-none"
          />
        </SheetHeader>

        <form
          onSubmit={handleFormSubmit}
          className="flex min-h-0 w-full flex-1 flex-col"
        >
          <SheetBody className="px-6 py-5">
            <div className="flex w-full flex-col gap-5">
              <p className="text-sm text-muted-foreground">
                {step === 1
                  ? "Set the basics for your space — type, name, and appearance."
                  : "Choose who can use this space's context and whose context it can read."}
              </p>

              {step === 1 ? (
                <div className="flex w-full flex-col gap-5">
                <div className="w-full space-y-2">
                  <Label>Type</Label>
                  <div className="grid w-full grid-cols-3 gap-2">
                    {SPACE_TYPE_OPTIONS.map((option) => {
                      const selected = spaceType === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={selected}
                          disabled={isSubmitting}
                          onClick={() => handleTypeChange(option.id)}
                          className={cn(
                            "flex w-full flex-col items-start gap-0.5 rounded-input border px-2.5 py-2 text-left transition-colors",
                            selected
                              ? "border-primary bg-primary/10"
                              : "border-border bg-muted/40 hover:bg-muted/70",
                          )}
                        >
                          <span
                            className={cn(
                              "text-sm font-medium",
                              selected ? "text-primary" : "text-foreground",
                            )}
                          >
                            {option.label}
                          </span>
                          <span className="text-[10px] leading-snug text-muted-foreground">
                            {option.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="w-full space-y-2">
                  <Label htmlFor="space-name">Name</Label>
                  <Input
                    id="space-name"
                    className="w-full"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Exploration"
                    disabled={isSubmitting}
                  />
                  {nameTaken ? (
                    <p className="text-xs text-destructive">
                      A space with this name already exists.
                    </p>
                  ) : null}
                </div>

                <div className="w-full space-y-2">
                  <Label>Icon</Label>
                  <SpaceIconPicker
                    value={iconId}
                    onChange={setIconId}
                    disabled={isSubmitting}
                  />
                </div>

                <div className="w-full space-y-2">
                  <Label>Color</Label>
                  <div className="grid w-full grid-cols-8 gap-1.5">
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
              </div>
              ) : (
                <SpaceContextAccessFields
                  existingSpaces={existingSpaces}
                  shareWith={shareWith}
                  readFrom={readFrom}
                  onShareWithChange={setShareWith}
                  onReadFromChange={setReadFrom}
                  disabled={isSubmitting}
                />
              )}

              {error ? <p className="w-full text-sm text-destructive">{error}</p> : null}
            </div>
          </SheetBody>

          <SheetFooter className="h-14 w-full shrink-0 flex-row items-center justify-between gap-2 border-t px-6 py-0 sm:justify-between sm:space-x-0">
            {step === 1 ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={!canContinueStep1}>
                  Continue
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => {
                    setError(null);
                    setStep(1);
                  }}
                >
                  Back
                </Button>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={isSubmitting}
                    onClick={() => void handleSubmit()}
                  >
                    Skip
                  </Button>
                  <Button type="submit" disabled={isSubmitting || !trimmedName || nameTaken}>
                    {isSubmitting ? "Creating…" : "Create space"}
                  </Button>
                </div>
              </>
            )}
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
