import { cn } from "@/lib/utils";

export type FormStep = {
  id: number;
  label: string;
};

type FormStepProgressBarProps = {
  steps: FormStep[];
  currentStep: number;
  className?: string;
};

export function FormStepProgressBar({ steps, currentStep, className }: FormStepProgressBarProps) {
  const totalSteps = steps.length;
  const currentIndex = steps.findIndex((s) => s.id === currentStep);
  const activeIndex = currentIndex >= 0 ? currentIndex : 0;
  const progressPercent = totalSteps > 1 ? ((activeIndex + 1) / totalSteps) * 100 : 100;
  const currentLabel = steps[activeIndex]?.label ?? "";
  const flush = className?.includes("rounded-none");

  return (
    <div
      className={cn("flex h-1 w-full gap-1", className)}
      role="progressbar"
      aria-valuenow={progressPercent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuetext={`${currentLabel}, step ${activeIndex + 1} of ${totalSteps}`}
    >
      {steps.map((step) => {
        const isFilled = step.id <= currentStep;

        return (
          <div
            key={step.id}
            className={cn(
              "h-full min-w-0 flex-1 overflow-hidden bg-muted",
              flush ? "rounded-none" : "rounded-full",
            )}
          >
            <div
              className={cn(
                "h-full bg-primary transition-[width] duration-300 ease-out",
                flush ? "rounded-none" : "rounded-full",
                isFilled ? "w-full" : "w-0",
              )}
            />
          </div>
        );
      })}
    </div>
  );
}

/** @deprecated Use FormStepProgressBar */
export const FormStepIndicator = FormStepProgressBar;
