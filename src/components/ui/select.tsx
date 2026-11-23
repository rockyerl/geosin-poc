import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

type SelectProps<T extends string> = Omit<ComponentProps<"select">, "value" | "onChange"> & {
  value: T;
  options: readonly SelectOption<T>[];
  onValueChange: (value: T) => void;
};

// The one shared select (native element). focus-visible:border-ring is a utility, so it outranks
// the base-layer focus rule that border-input would otherwise win over.
export function Select<T extends string>({
  value,
  options,
  onValueChange,
  className,
  ...rest
}: SelectProps<T>) {
  return (
    <select
      {...rest}
      value={value}
      onChange={(e) => {
        const next = options.find((o) => o.value === e.target.value);
        if (next) onValueChange(next.value);
      }}
      className={cn(
        "h-control rounded-sm border border-input bg-background px-2 text-sm text-foreground hover:border-muted-foreground focus-visible:border-ring disabled:opacity-50 aria-invalid:border-destructive",
        className,
      )}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
