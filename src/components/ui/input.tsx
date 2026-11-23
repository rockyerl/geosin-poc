import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, ...rest }: ComponentProps<"input">) {
  return (
    <input
      {...rest}
      className={cn(
        "h-control rounded-sm border border-input bg-background px-2 text-sm text-foreground hover:border-muted-foreground focus-visible:border-ring disabled:opacity-50 aria-invalid:border-destructive",
        className,
      )}
    />
  );
}
