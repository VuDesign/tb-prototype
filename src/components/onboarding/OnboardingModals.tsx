import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Layers } from "lucide-react";

import { CreateProjectForm } from "@/components/onboarding/CreateProjectForm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useWorkspace } from "@/contexts/WorkspaceContext";
import { spacePath } from "@/lib/onboarding-routes";

const STRUCTURE_STEPS = [
  { label: "Project", desc: "Your top-level workspace — knowledge and work live here" },
  { label: "Threads", desc: "Where you work with AI inside a Project" },
  { label: "Spaces & Documents", desc: "Organize outputs, files, and saved knowledge (coming soon)" },
] as const;

function blockDismiss(e: Event) {
  e.preventDefault();
}

export function OnboardingModals() {
  const navigate = useNavigate();
  const { onboardingCompleted, onboardingPhase, ensureUser, setOnboardingPhase } = useWorkspace();

  useEffect(() => {
    ensureUser();
  }, [ensureUser]);

  if (onboardingCompleted) {
    return null;
  }

  const showIntro = onboardingPhase === "intro";
  const showCreateProject = onboardingPhase === "create_project";

  return (
    <>
      <Dialog open={showIntro}>
        <DialogContent
          className="sm:max-w-lg"
          showClose={false}
          onInteractOutside={blockDismiss}
          onEscapeKeyDown={blockDismiss}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Layers className="h-5 w-5 text-primary" />
              Welcome to TreadBase
            </DialogTitle>
            <DialogDescription>
              A structured AI workspace — not isolated chats. Here is how your work is organized.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-3 rounded-lg bg-muted p-4">
              {STRUCTURE_STEPS.map((step, i) => (
                <div key={step.label} className="flex items-start gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground">
                    {i + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{step.label}</div>
                    <div className="text-xs text-muted-foreground">{step.desc}</div>
                  </div>
                  {i < STRUCTURE_STEPS.length - 1 && (
                    <ArrowRight className="mt-2 h-4 w-4 shrink-0 text-muted-foreground" />
                  )}
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              You are in the app now — use the sidebar for Platform items and Projects. Next, create
              your first Project to set up your workspace.
            </p>
          </div>

          <Button className="w-full" onClick={() => setOnboardingPhase("create_project")}>
            Create your first Project
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={showCreateProject}>
        <DialogContent
          className="max-h-[90vh] overflow-y-auto sm:max-w-xl"
          showClose={false}
          onInteractOutside={blockDismiss}
          onEscapeKeyDown={blockDismiss}
        >
          <CreateProjectForm
            variant="onboarding"
            idPrefix="onboarding-project"
            onSuccess={(projectId, firstSpaceId) => {
              navigate(spacePath(projectId, firstSpaceId), { replace: true });
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
