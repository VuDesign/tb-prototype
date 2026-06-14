import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FormStepProgressBar } from "@/components/ui/form-step-indicator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { ProjectTypeIcon } from "@/lib/project-type-icons";
import { ProjectValidationError } from "@/services/project-service";
import {
  PROJECT_TYPE_LABELS,
  PROJECT_TYPES,
  type ProjectType,
} from "@/types/workspace";

const PROJECT_FORM_STEPS = [
  { id: 1, label: "General" },
  { id: 2, label: "Context" },
] as const;

type CreateProjectFormProps = {
  onSuccess: (projectId: string, firstSpaceId: string) => void;
  variant?: "onboarding" | "new";
  idPrefix?: string;
};

type FormStep = 1 | 2;

export function CreateProjectForm({
  onSuccess,
  variant = "new",
  idPrefix = "new-project",
}: CreateProjectFormProps) {
  const { createProject } = useWorkspace();
  const isOnboarding = variant === "onboarding";

  const [step, setStep] = useState<FormStep>(1);
  const [type, setType] = useState<ProjectType>("other");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startingContext, setStartingContext] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedName = name.trim();
  const canContinueStep1 = trimmedName.length > 0 && !isSubmitting;

  const submitProject = async (context?: string) => {
    setIsSubmitting(true);
    setError(null);

    try {
      const result = await createProject(
        {
          name,
          description,
          type,
          startingContext: context?.trim() || undefined,
        },
        {
          contextSource: isOnboarding ? "onboarding" : "user",
          completeOnboarding: isOnboarding,
        },
      );
      const firstSpace = result.spaces[0];
      if (!firstSpace) throw new Error("No space created");
      onSuccess(result.project.id, firstSpace.id);
    } catch (err) {
      if (err instanceof ProjectValidationError) {
        setError(err.message);
      } else {
        setError("Could not create your project. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleContinue = (e: FormEvent) => {
    e.preventDefault();
    if (!canContinueStep1) return;
    setError(null);
    setStep(2);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    await submitProject(startingContext);
  };

  const handleSkipContext = async () => {
    if (isSubmitting) return;
    await submitProject();
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <h2 className="text-xl font-semibold tracking-tight">
            {step === 1
              ? isOnboarding
                ? "Create your first Project"
                : "Create Project"
              : "Starting context"}
          </h2>
          <p className="text-sm text-muted-foreground">
          {step === 1
            ? isOnboarding
              ? "Your Project becomes the main workspace for AI conversations, documents, and knowledge in TreadBase."
              : "Add a new Project to organize work, threads, and knowledge separately."
            : "Optional background for AI — notes, goals, requirements, or research. You can skip this step."}
          </p>
        </div>
        <FormStepProgressBar steps={[...PROJECT_FORM_STEPS]} currentStep={step} />
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Could not create project</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {step === 1 ? (
        <form onSubmit={handleContinue} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-type`}>Project type</Label>
            <Select value={type} onValueChange={(v) => setType(v as ProjectType)} disabled={isSubmitting}>
              <SelectTrigger id={`${idPrefix}-type`} className="text-left">
                <SelectValue placeholder="Select a type" />
              </SelectTrigger>
              <SelectContent>
                {PROJECT_TYPES.map((t) => (
                  <SelectItem key={t} value={t} textValue={PROJECT_TYPE_LABELS[t]}>
                    <span className="flex items-center gap-2">
                      <ProjectTypeIcon type={t} />
                      <span>{PROJECT_TYPE_LABELS[t]}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-name`}>
              Project name <span className="text-destructive">*</span>
            </Label>
            <Input
              id={`${idPrefix}-name`}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Q3 Product Launch"
              maxLength={120}
              required
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-description`}>Short description</Label>
            <Textarea
              id={`${idPrefix}-description`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this project about?"
              rows={2}
              disabled={isSubmitting}
            />
          </div>

          <Button type="submit" className="w-full" disabled={!canContinueStep1}>
            Continue
          </Button>
        </form>
      ) : (
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-context`}>Starting context (optional)</Label>
            <Textarea
              id={`${idPrefix}-context`}
              value={startingContext}
              onChange={(e) => setStartingContext(e.target.value)}
              placeholder="Paste or write background information..."
              rows={5}
              disabled={isSubmitting}
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              className="sm:flex-1"
              disabled={isSubmitting}
              onClick={() => {
                setError(null);
                setStep(1);
              }}
            >
              Back
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="sm:flex-1"
              disabled={isSubmitting}
              onClick={handleSkipContext}
            >
              Skip
            </Button>
            <Button type="submit" className="sm:flex-1" disabled={isSubmitting} aria-busy={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin" />
                  Creating…
                </>
              ) : (
                "Create Project"
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
