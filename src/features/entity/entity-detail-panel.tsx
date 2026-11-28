import { useMutation, useQuery } from "@connectrpc/connect-query";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarRange, Map as MapIcon, Pin, PinOff, Share2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { ConfidenceBadge } from "@/components/confidence-badge";
import { DummyBadge, hasDummySource } from "@/components/dummy-badge";
import { EntityTypeIcon } from "@/components/entity-type-icon";
import { ErrorNotice } from "@/components/error-notice";
import { hasIndicatorSignal, IndicatorLabel } from "@/components/indicator-label";
import { LoggedMark, SourceList } from "@/components/source-list";
import { Button } from "@/components/ui/button";
import { CaseService } from "@/gen/geosint/cases/v1/cases_pb";
import {
  EntityService,
  EntityType,
  type Relationship,
  RelationshipType,
} from "@/gen/geosint/entity/v1/entity_pb";
import { useCaseSession } from "@/lib/case-session";
import { useSelectionBus } from "@/lib/selection-bus";
import { usePinnedEntityIds } from "@/lib/use-pinned-entities";
import { cn } from "@/lib/utils";

type DetailTab = "overview" | "sources" | "relationships";

function relationshipKey(type: RelationshipType) {
  switch (type) {
    case RelationshipType.OWNS:
      return "owns" as const;
    case RelationshipType.USES_DEVICE:
      return "usesDevice" as const;
    case RelationshipType.FOLLOWS:
      return "follows" as const;
    case RelationshipType.MENTIONS:
      return "mentions" as const;
    case RelationshipType.REPLIES_TO:
      return "repliesTo" as const;
    case RelationshipType.SHARES_CONTENT:
      return "sharesContent" as const;
    case RelationshipType.CO_ACTIVE_WITH:
      return "coActiveWith" as const;
    case RelationshipType.LOCATED_AT:
      return "locatedAt" as const;
    case RelationshipType.PARTICIPATED_IN:
      return "participatedIn" as const;
    case RelationshipType.SAME_AS_CANDIDATE:
      return "sameAsCandidate" as const;
    default:
      return "unspecified" as const;
  }
}

export interface EntityDetailPanelProps {
  entityId: string;
  onSelectEntity?: (entityId: string) => void;
  entityNamesById?: ReadonlyMap<string, string>;
}

export function EntityDetailPanel({
  entityId,
  onSelectEntity,
  entityNamesById,
}: EntityDetailPanelProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const caseId = useCaseSession((s) => s.caseId);
  const selectEntities = useSelectionBus((s) => s.selectEntities);
  const setNarrative = useSelectionBus((s) => s.setNarrative);
  const focusLocation = useSelectionBus((s) => s.focusLocation);
  const { ids: pinnedIds } = usePinnedEntityIds();
  const [tab, setTab] = useState<DetailTab>("overview");

  const query = useQuery(EntityService.method.getEntity, { id: entityId });
  const pinMutation = useMutation(CaseService.method.pinEntity, {
    onSuccess: () => {
      void queryClient.invalidateQueries();
    },
  });
  const unpinMutation = useMutation(CaseService.method.unpinEntity, {
    onSuccess: () => {
      void queryClient.invalidateQueries();
    },
  });

  if (query.isPending) {
    return (
      <div className="grid gap-3 p-gutter">
        <div className="h-6 w-2/3 animate-pulse rounded-sm bg-muted" />
        <div className="h-row animate-pulse rounded-sm bg-muted" />
        <div className="h-24 animate-pulse rounded-sm bg-muted" />
      </div>
    );
  }

  if (query.error) {
    return (
      <div className="p-gutter">
        <ErrorNotice error={query.error} />
      </div>
    );
  }

  const entity = query.data?.entity;
  if (!entity) {
    return <p className="p-gutter text-sm text-muted-foreground">{t("entity.detail.notFound")}</p>;
  }

  const relationships = query.data?.relationships ?? [];
  const isPinned = pinnedIds.includes(entity.id);
  const isDummy = hasDummySource(entity.sources);
  const isIndicator = hasIndicatorSignal(entity.confidence);
  const attrEntries = Object.entries(entity.attrs);

  const groupedRelationships = relationships.reduce<Map<RelationshipType, Relationship[]>>(
    (acc, rel) => {
      const list = acc.get(rel.type) ?? [];
      list.push(rel);
      acc.set(rel.type, list);
      return acc;
    },
    new Map(),
  );

  const showOnMap = () => {
    selectEntities([entity.id]);
    if (entity.type === EntityType.NARRATIVE) {
      setNarrative(entity.id);
    }
    if (entity.location) {
      focusLocation({ lat: entity.location.lat, lon: entity.location.lon, zoom: 12 });
    }
    if (caseId) void navigate(`/cases/${caseId}/map`);
  };

  const openInGraph = () => {
    selectEntities([entity.id]);
    if (caseId) void navigate(`/cases/${caseId}/graph`);
  };

  const showTimeline = () => {
    selectEntities([entity.id]);
    if (caseId) void navigate(`/cases/${caseId}/timeline`);
  };

  const togglePin = () => {
    if (isPinned) unpinMutation.mutate({ entityId: entity.id });
    else pinMutation.mutate({ entityId: entity.id });
  };

  return (
    <section
      aria-label={t("entity.detail.ariaLabel")}
      className="flex h-full min-h-0 flex-col divide-y divide-border"
    >
      <div className="grid gap-3 p-gutter">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="grid min-w-0 gap-1">
            <EntityTypeIcon type={entity.type} showLabel />
            <h2 className="text-base font-semibold text-foreground">{entity.displayName}</h2>
            <code className="font-mono text-xs text-subtle-foreground">{entity.id}</code>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <ConfidenceBadge confidence={entity.confidence} />
            {isIndicator ? <IndicatorLabel /> : null}
            {isDummy ? <DummyBadge /> : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={isPinned ? "secondary" : "primary"}
            size="sm"
            disabled={pinMutation.isPending || unpinMutation.isPending}
            onClick={togglePin}
          >
            {isPinned ? (
              <>
                <PinOff aria-hidden="true" className="size-3.5" />
                {t("entity.actions.unpin")}
              </>
            ) : (
              <>
                <Pin aria-hidden="true" className="size-3.5" />
                {t("entity.actions.pin")}
              </>
            )}
          </Button>
          <Button variant="secondary" size="sm" onClick={showOnMap}>
            <MapIcon aria-hidden="true" className="size-3.5" />
            {t("entity.actions.showOnMap")}
          </Button>
          <Button variant="secondary" size="sm" onClick={openInGraph}>
            <Share2 aria-hidden="true" className="size-3.5" />
            {t("entity.actions.openInGraph")}
          </Button>
          <Button variant="secondary" size="sm" onClick={showTimeline}>
            <CalendarRange aria-hidden="true" className="size-3.5" />
            {t("entity.actions.showTimeline")}
          </Button>
          <LoggedMark />
        </div>
      </div>

      <div
        role="tablist"
        aria-label={t("entity.tabs.ariaLabel")}
        className="flex gap-1 bg-surface-inset px-gutter py-1.5"
      >
        {(
          [
            { id: "overview", label: t("entity.tabs.overview") },
            { id: "sources", label: `${t("entity.tabs.sources")} (${entity.sources.length})` },
            {
              id: "relationships",
              label: `${t("entity.tabs.relationships")} (${relationships.length})`,
            },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              "rounded-sm px-2.5 py-1 text-xs font-medium transition-colors",
              tab === item.id
                ? "bg-card text-foreground shadow-elevation-1"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-gutter">
        {tab === "overview" ? (
          <div className="grid gap-4">
            {entity.location ? (
              <div className="grid gap-1 rounded-md border border-border bg-surface-inset p-2.5 text-xs">
                <span className="font-medium text-muted-foreground">
                  {t("entity.detail.coordinates")}
                </span>
                <code className="font-mono text-foreground tabular-nums">
                  {entity.location.lat.toFixed(4)}, {entity.location.lon.toFixed(4)}
                </code>
              </div>
            ) : null}

            <div className="grid gap-1.5">
              <h3 className="text-xs font-semibold text-muted-foreground">
                {t("entity.detail.attributes")}
              </h3>
              {attrEntries.length === 0 ? (
                <p className="text-xs text-muted-foreground">{t("entity.detail.noAttributes")}</p>
              ) : (
                <table className="w-full border-collapse text-xs">
                  <tbody>
                    {attrEntries.map(([key, val]) => (
                      <tr key={key} className="border-b border-border last:border-b-0">
                        <th
                          scope="row"
                          className="w-36 py-1.5 pr-3 text-left font-medium text-muted-foreground"
                        >
                          {key}
                        </th>
                        <td className="py-1.5 font-mono break-all text-foreground">{val}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="grid gap-1.5">
              <h3 className="text-xs font-semibold text-muted-foreground">
                {t("entity.tabs.sources")} ({entity.sources.length})
              </h3>
              <SourceList sources={entity.sources} />
            </div>
          </div>
        ) : null}

        {tab === "sources" ? <SourceList sources={entity.sources} /> : null}

        {tab === "relationships" ? (
          groupedRelationships.size === 0 ? (
            <p className="text-xs text-muted-foreground">{t("entity.relationships.empty")}</p>
          ) : (
            <div className="grid gap-4">
              {[...groupedRelationships.entries()].map(([relType, items]) => {
                const rKey = relationshipKey(relType);
                return (
                  <div key={relType} className="grid gap-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                      <span>{t(`entity.relationships.types.${rKey}`)}</span>
                      <span className="tabular-nums">{items.length}</span>
                    </div>
                    <div className="grid gap-1.5">
                      {items.map((rel) => {
                        const peerId = rel.fromId === entity.id ? rel.toId : rel.fromId;
                        const peerLabel = entityNamesById?.get(peerId) ?? peerId;
                        const relDummy = hasDummySource(rel.sources);
                        return (
                          <div
                            key={rel.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-inset px-2.5 py-2 text-xs"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (onSelectEntity) onSelectEntity(peerId);
                                else if (caseId) void navigate(`/cases/${caseId}/entity/${peerId}`);
                              }}
                              className="min-w-0 truncate text-left font-medium text-foreground underline-offset-2 hover:underline"
                            >
                              {peerLabel}
                            </button>
                            <div className="flex items-center gap-1.5">
                              <ConfidenceBadge confidence={rel.confidence} compact />
                              {relDummy ? <DummyBadge /> : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : null}
      </div>
    </section>
  );
}
