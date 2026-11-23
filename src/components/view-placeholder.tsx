import type { ParseKeys } from "i18next";
import { useTranslation } from "react-i18next";
import { DummyIndicator } from "@/components/dummy-indicator";
import { ErrorNotice } from "@/components/error-notice";

interface ViewPlaceholderProps {
  titleKey: ParseKeys;
  descriptionKey: ParseKeys;
  query: { isPending: boolean; error: unknown; data?: string };
}

// Stand-in body for each view until specs 002-006: proves the RPC works under the case context.
export function ViewPlaceholder({ titleKey, descriptionKey, query }: ViewPlaceholderProps) {
  const { t } = useTranslation();

  return (
    <section className="grid max-w-3xl gap-3 rounded-lg border border-border bg-card p-gutter shadow-elevation-1">
      <h2 className="text-xl font-semibold">{t(titleKey)}</h2>
      <p className="text-sm text-muted-foreground">{t(descriptionKey)}</p>
      {query.isPending ? (
        <div className="h-row w-48 animate-pulse rounded-sm bg-muted" />
      ) : query.error ? (
        <ErrorNotice error={query.error} />
      ) : query.data ? (
        <p className="flex flex-wrap items-center gap-2 text-sm tabular-nums">
          <span data-testid="view-probe">{query.data}</span>
          <DummyIndicator />
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">{t("views.empty")}</p>
      )}
    </section>
  );
}
