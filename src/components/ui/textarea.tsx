import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Textarea({ className, ...rest }: ComponentProps<"textarea">) {
  return (
    <textarea
      {...rest}
      className={cn(
        "min-h-20 rounded-sm border border-input bg-background px-2 py-2 text-sm text-foreground hover:border-muted-foreground focus-visible:border-ring disabled:opacity-50 aria-invalid:border-destructive",
        className,
      )}
    />
  );
}
