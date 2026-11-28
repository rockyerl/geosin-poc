import { FlaskConical } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SourceRef } from "@/gen/geosint/common/v1/common_pb";
import { cn } from "@/lib/utils";

export function hasDummySource(sources: readonly SourceRef[]): boolean {
  return sources.some((s) => s.isDummy);
}

// Visible wherever an entity, link or event derives from a dummy source (CLAUDE.md §3 rule 4).
export function DummyBadge({ className }: { className?: string }) {
  const { t } = useTranslation();

  return (
    <span
      title={t("shell.dummy.hint")}
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1 rounded-sm border border-dummy-border bg-dummy px-1.5 text-xs font-medium text-dummy-foreground",
        className,
      )}
    >
      <FlaskConical aria-hidden="true" className="size-3 shrink-0" />
      {t("shell.dummy.label")}
    </span>
  );
}
