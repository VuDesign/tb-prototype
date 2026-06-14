import { Toaster as Sonner } from "sonner";

/** App-wide toast host — mount once near the root. */
export function Toaster() {
  return (
    <Sonner
      position="bottom-right"
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "rounded-input border border-border bg-background text-foreground shadow-md",
          title: "text-sm font-medium",
          description: "text-sm text-muted-foreground",
          closeButton: "border-border bg-background text-muted-foreground",
          success: "border-border bg-background text-foreground",
          error: "border-destructive/40 bg-background text-foreground",
        },
      }}
    />
  );
}
