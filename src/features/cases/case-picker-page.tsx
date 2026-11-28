import { useQuery } from "@connectrpc/connect-query";
import { Plus } from "lucide-react";
import { type KeyboardEvent, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useCaseActions } from "@/app/use-case-actions";
import { ErrorNotice } from "@/components/error-notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CaseService, CaseState } from "@/gen/geosint/cases/v1/cases_pb";
import { useAuth } from "@/lib/auth/auth-context";
import { PURPOSE_MAX } from "@/lib/case-session";
import { cn } from "@/lib/utils";
import { NewCaseDialog } from "./new-case-dialog";

export function CasePickerPage() {
  const { t } = useTranslation();
  const { session } = useAuth();
  const { openCase } = useCaseActions();
  const listId = useId();
  const filterId = useId();
  const purposeId = useId();
  const purposeRef = useRef<HTMLTextAreaElement>(null);
  const [includeClosed, setIncludeClosed] = useState(false);
  const [filter, setFilter] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [customPurpose, setCustomPurpose] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const query = useQuery(CaseService.method.listCases, { includeClosed });
  const needle = filter.trim().toLowerCase();
  const cases = (query.data?.cases ?? []).filter((c) => c.title.toLowerCase().includes(needle));
  // Pre-select the first visible case until the analyst chooses another (spec 001 FR-004).
  const effectiveSelectedId =
    selectedId !== null && cases.some((c) => c.id === selectedId)
      ? selectedId
      : (cases[0]?.id ?? null);
  const selected = cases.find((c) => c.id === effectiveSelectedId) ?? null;
  // Derive the default purpose from i18n until edited so language switches leave no stale text.
  const purpose = customPurpose ?? t("cases.purpose.default");
  const canOpen = !!selected && purpose.trim() !== "";

  const submit = () => {
    if (selected && canOpen) openCase({ id: selected.id, title: selected.title }, purpose.trim());
  };

  const onListKeyDown = (e: KeyboardEvent) => {
    if (cases.length === 0) return;
    const at = cases.findIndex((c) => c.id === effectiveSelectedId);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedId(cases[Math.min(at + 1, cases.length - 1)]?.id ?? null);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedId(cases[Math.max(at - 1, 0)]?.id ?? null);
    } else if (e.key === "Enter" && selected) {
      e.preventDefault();
      if (canOpen) submit();
      else purposeRef.current?.focus();
    }
  };

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-96 flex-col justify-between bg-sidebar p-8 text-sidebar-foreground lg:flex">
        <div className="grid gap-2">
          <div className="flex items-center gap-2 text-base font-semibold">
            <img src="/favicon.svg" alt="" className="size-6" />
            {t("app.name")}
          </div>
          <p className="text-sm">{t("app.tagline")}</p>
        </div>
        <div className="grid gap-0.5">
          <p className="text-sm">{t("cases.signedInAs", { name: session.displayName })}</p>
          <p className="text-xs text-sidebar-foreground">
            {session.roles.map((r) => t(`roles.${r}`)).join(", ")}
          </p>
        </div>
      </aside>

      <main className="flex flex-1 items-center justify-center bg-background p-gutter">
        <div className="grid w-full max-w-xl gap-4 rounded-lg border border-border bg-card p-gutter shadow-elevation-1">
          <div className="grid gap-1">
            <h1 className="text-xl font-semibold">{t("cases.title")}</h1>
            <p className="text-sm text-muted-foreground">{t("cases.subtitle")}</p>
          </div>

          <div className="grid gap-1">
            <label htmlFor={filterId} className="text-xs font-medium text-muted-foreground">
              {t("cases.filter")}
            </label>
            <Input id={filterId} value={filter} onChange={(e) => setFilter(e.target.value)} />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeClosed}
              onChange={(e) => setIncludeClosed(e.target.checked)}
            />
            {t("cases.showClosed")}
          </label>

          {query.isPending ? (
            <div className="grid gap-1">
              <div className="h-row animate-pulse rounded-sm bg-muted" />
              <div className="h-row animate-pulse rounded-sm bg-muted" />
              <div className="h-row animate-pulse rounded-sm bg-muted" />
            </div>
          ) : query.error ? (
            <ErrorNotice error={query.error} />
          ) : cases.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("cases.empty")}</p>
          ) : (
            <div
              id={listId}
              role="listbox"
              tabIndex={0}
              aria-label={t("cases.list")}
              aria-activedescendant={selected ? `${listId}-${selected.id}` : undefined}
              onKeyDown={onListKeyDown}
              className="grid max-h-72 gap-0.5 overflow-auto rounded-sm border border-border bg-surface-inset p-1"
            >
              {cases.map((c) => (
                // biome-ignore lint/a11y/useKeyWithClickEvents: keys are handled on the listbox
                <div
                  key={c.id}
                  id={`${listId}-${c.id}`}
                  role="option"
                  tabIndex={-1}
                  aria-selected={c.id === effectiveSelectedId}
                  onClick={() => setSelectedId(c.id)}
                  className={cn(
                    "flex h-row cursor-pointer items-center justify-between gap-2 rounded-sm px-2 text-sm hover:bg-muted",
                    c.id === effectiveSelectedId &&
                      "bg-accent text-accent-foreground hover:bg-accent",
                  )}
                >
                  <span title={c.title} className="min-w-0 truncate">
                    {c.title}
                  </span>
                  {c.state === CaseState.CLOSED ? (
                    <span className="shrink-0 rounded-sm bg-muted px-1.5 text-xs text-muted-foreground">
                      {t("cases.closed")}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          )}

          <div className="grid gap-1">
            <label htmlFor={purposeId} className="text-xs font-medium text-muted-foreground">
              {t("cases.purpose.label")}
            </label>
            <Textarea
              id={purposeId}
              ref={purposeRef}
              required
              maxLength={PURPOSE_MAX}
              value={purpose}
              onChange={(e) => setCustomPurpose(e.target.value)}
            />
            <div className="flex justify-between gap-2 text-xs text-muted-foreground">
              <span>{t("cases.purpose.hint")}</span>
              <span className="tabular-nums">
                {t("cases.purpose.count", { count: [...purpose].length, max: PURPOSE_MAX })}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreating(true)}>
              <Plus aria-hidden="true" className="size-4" />
              {t("cases.new")}
            </Button>
            <Button disabled={!canOpen} onClick={submit}>
              {t("cases.open")}
            </Button>
          </div>
        </div>
      </main>

      <NewCaseDialog open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
