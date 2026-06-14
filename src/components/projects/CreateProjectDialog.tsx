import { useNavigate } from "react-router-dom";

import { CreateProjectForm } from "@/components/onboarding/CreateProjectForm";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { spacePath } from "@/lib/onboarding-routes";

type CreateProjectDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function CreateProjectDialog({ open, onOpenChange }: CreateProjectDialogProps) {
  const navigate = useNavigate();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader className="sr-only">
          <DialogTitle>Create Project</DialogTitle>
          <DialogDescription>Add a new project to your workspace</DialogDescription>
        </DialogHeader>
        <CreateProjectForm
          variant="new"
          idPrefix="sidebar-new-project"
          onSuccess={(projectId, firstSpaceId) => {
            onOpenChange(false);
            navigate(spacePath(projectId, firstSpaceId));
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
