import { createClient } from "@connectrpc/connect";
import { useTransport } from "@connectrpc/connect-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfidenceBadge } from "@/components/confidence-badge";
import { DummyBadge, hasDummySource } from "@/components/dummy-badge";
import {
  ENTITY_FILTER_TYPES,
  EntityTypeIcon,
  getEntityTypeVisual,
} from "@/components/entity-type-icon";
import { ErrorNotice } from "@/components/error-notice";
import { Input } from "@/components/ui/input";
import { EntityDetailPanel } from "@/features/entity/entity-detail-panel";
import { type Entity, EntityService, type EntityType } from "@/gen/geosint/entity/v1/entity_pb";
import { usePreferences } from "@/lib/preferences";
import { cn } from "@/lib/utils";

function secondaryMeta(entity: Entity): string {
  const parts: string[] = [];
  if (entity.attrs.layer_group) parts.push(entity.attrs.layer_group);
  if (entity.attrs.facility_class) parts.push(entity.attrs.facility_class);
  if (entity.attrs.force_side) parts.push(entity.attrs.force_side);
  if (entity.attrs.mmsi) parts.push(`MMSI ${entity.attrs.mmsi}`);
  if (entity.attrs.icao_hex) parts.push(`ICAO ${entity.attrs.icao_hex}`);
  if (entity.attrs.lac_cid) parts.push(entity.attrs.lac_cid);
  if (entity.attrs.ethno_linguistic) parts.push(entity.attrs.ethno_linguistic);
  if (entity.attrs.event_type) parts.push(entity.attrs.event_type);
  if (entity.attrs.aor_code) parts.push(entity.attrs.aor_code);
  return parts.slice(0, 2).join(" · ");
}

export function SearchView() {
  const { t } = useTranslation();
  const transport = useTransport();
  const density = usePreferences((s) => s.density);
  const searchInputId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);

  const [queryText, setQueryText] = useState("");
  const [selectedTypes, setSelectedTypes] = useState<EntityType[]>([]);
  const [results, setResults] = useState<Entity[]>([]);
  const [streaming, setStreaming] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [activeEntityId, setActiveEntityId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const abort = new AbortController();
    setStreaming(true);
    setError(null);
    setResults([]);

    const run = async () => {
      try {
        const client = createClient(EntityService, transport);
        const collected: Entity[] = [];
        for await (const res of client.searchEntities(
          {
            query: queryText,
            types: selectedTypes,
            page: { pageSize: 500 },
          },
          { signal: abort.signal },
        )) {
          if (cancelled) return;
          if (res.entity) {
            collected.push(res.entity);
            setResults([...collected]);
          }
        }
      } catch (err) {
        if (!cancelled && !abort.signal.aborted) {
          setError(err);
        }
      } finally {
        if (!cancelled) setStreaming(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
      abort.abort();
    };
  }, [transport, queryText, selectedTypes]);

  const effectiveActiveId =
    activeEntityId !== null && results.some((e) => e.id === activeEntityId)
      ? activeEntityId
      : (results[0]?.id ?? null);

  const entityNamesById = useMemo(
    () => new Map(results.map((e) => [e.id, e.displayName])),
    [results],
  );

  const rowHeight = density === "comfortable" ? 44 : 36;
  const virtualizer = useVirtualizer({
    count: results.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 10,
    initialRect: { width: 640, height: 640 },
  });

  const virtualItems = virtualizer.getVirtualItems();
  const visibleRows =
    virtualItems.length > 0
      ? virtualItems
      : results.slice(0, 25).map((_, index) => ({
          index,
          size: rowHeight,
          start: index * rowHeight,
        }));
  const toggleType = (type: EntityType) => {
    setSelectedTypes((prev) =>
      prev.includes(type) ? prev.filter((item) => item !== type) : [...prev, type],
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold">{t("views.search.title")}</h2>
          <p className="text-xs text-muted-foreground">{t("search.subtitle")}</p>
        </div>
        <p
          data-testid="view-probe"
          className="text-xs font-medium text-muted-foreground tabular-nums"
        >
          {t("views.search.probe", { count: results.length })}
        </p>
      </div>

      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-12">
        <section
          aria-label={t("search.resultsAria")}
          className="flex min-h-0 flex-col rounded-lg border border-border bg-card shadow-elevation-1 lg:col-span-7"
        >
          <div className="grid gap-2.5 border-b border-border p-3">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <label htmlFor={searchInputId} className="sr-only">
                {t("search.inputLabel")}
              </label>
              <Input
                id={searchInputId}
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder={t("search.placeholder")}
                className="w-full pl-8"
              />
            </div>

            <fieldset aria-label={t("search.filterAria")} className="flex flex-wrap gap-1.5">
              <button
                type="button"
                aria-pressed={selectedTypes.length === 0}
                onClick={() => setSelectedTypes([])}
                className={cn(
                  "inline-flex h-6 items-center rounded-sm border px-2 text-xs font-medium transition-colors",
                  selectedTypes.length === 0
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border bg-surface-inset text-muted-foreground hover:text-foreground",
                )}
              >
                {t("search.allTypes")}
              </button>
              {ENTITY_FILTER_TYPES.map((type) => {
                const active = selectedTypes.includes(type);
                const visual = getEntityTypeVisual(type);
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleType(type)}
                    className={cn(
                      "inline-flex h-6 items-center gap-1.5 rounded-sm border px-2 text-xs font-medium transition-colors",
                      active
                        ? "border-primary bg-accent text-accent-foreground"
                        : "border-border bg-surface-inset text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <EntityTypeIcon type={type} />
                    <span>{t(`entity.types.${visual.key}`)}</span>
                  </button>
                );
              })}
            </fieldset>
          </div>

          {error ? (
            <div className="p-gutter">
              <ErrorNotice error={error} />
            </div>
          ) : streaming && results.length === 0 ? (
            <div className="grid gap-1.5 p-3">
              <div className="h-row animate-pulse rounded-sm bg-muted" />
              <div className="h-row animate-pulse rounded-sm bg-muted" />
              <div className="h-row animate-pulse rounded-sm bg-muted" />
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
              {t("search.empty")}
            </div>
          ) : (
            <div
              ref={scrollRef}
              role="listbox"
              aria-label={t("search.resultsAria")}
              className="min-h-0 flex-1 overflow-auto p-1.5"
            >
              <div
                className="relative w-full"
                style={{ height: `${virtualizer.getTotalSize()}px` }}
              >
                {visibleRows.map((virtualRow) => {
                  const entity = results[virtualRow.index];
                  if (!entity) return null;
                  const isSelected = entity.id === effectiveActiveId;
                  const meta = secondaryMeta(entity);
                  const isDummy = hasDummySource(entity.sources);

                  return (
                    <div
                      key={entity.id}
                      role="option"
                      tabIndex={0}
                      aria-selected={isSelected}
                      onClick={() => setActiveEntityId(entity.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setActiveEntityId(entity.id);
                        }
                      }}
                      style={{
                        height: `${virtualRow.size}px`,
                        transform: `translateY(${virtualRow.start}px)`,
                      }}
                      className={cn(
                        "absolute top-0 left-0 flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm px-2.5 text-sm transition-colors hover:bg-muted",
                        isSelected && "bg-accent text-accent-foreground hover:bg-accent",
                      )}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <EntityTypeIcon type={entity.type} />
                        <span
                          title={entity.displayName}
                          className="truncate font-condensed font-medium"
                        >
                          {entity.displayName}
                        </span>
                        {meta ? (
                          <span className="hidden truncate text-xs text-muted-foreground sm:inline">
                            {meta}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {t("search.sourceCount", { count: entity.sources.length })}
                        </span>
                        <ConfidenceBadge confidence={entity.confidence} compact />
                        {isDummy ? <DummyBadge /> : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <div className="min-h-0 overflow-hidden rounded-lg border border-border bg-card shadow-elevation-1 lg:col-span-5">
          {effectiveActiveId ? (
            <EntityDetailPanel
              entityId={effectiveActiveId}
              onSelectEntity={(id) => setActiveEntityId(id)}
              entityNamesById={entityNamesById}
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
              {t("search.selectPrompt")}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
