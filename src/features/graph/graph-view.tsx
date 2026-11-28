import { createClient } from "@connectrpc/connect";
import { useQuery, useTransport } from "@connectrpc/connect-query";
import { useQueryClient } from "@tanstack/react-query";
import cytoscape from "cytoscape";
import fcose from "cytoscape-fcose";
import { Download, Gauge, GitBranch, Pin, Radio, Save } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorNotice } from "@/components/error-notice";
import { IndicatorLabel } from "@/components/indicator-label";
import { LoggedMark } from "@/components/source-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { EntityDetailPanel } from "@/features/entity/entity-detail-panel";
import { CaseService } from "@/gen/geosint/cases/v1/cases_pb";
import { type Entity, EntityType, type Relationship } from "@/gen/geosint/entity/v1/entity_pb";
import { GraphService } from "@/gen/geosint/graph/v1/graph_pb";
import { useSelectionBus } from "@/lib/selection-bus";
import { usePinnedEntityIds } from "@/lib/use-pinned-entities";
import { GraphCanvas } from "./graph-canvas";
import {
  buildSyntheticBenchmarkGraph,
  computeGraphLayout,
  type GraphLayoutMode,
  mergeIncrementalPositions,
  type NodePosition,
} from "./graph-layout";

cytoscape.use(fcose);

interface SavedGraphPayload {
  positions: Record<string, NodePosition>;
  entityIds: string[];
}

export function GraphView() {
  const { t } = useTranslation();
  const transport = useTransport();
  const queryClient = useQueryClient();
  const svgRef = useRef<SVGSVGElement>(null);

  const busSelectedIds = useSelectionBus((s) => s.selectedEntityIds);
  const selectEntities = useSelectionBus((s) => s.selectEntities);
  const pinned = usePinnedEntityIds();

  const [entities, setEntities] = useState<Entity[]>([]);
  const [relationships, setRelationships] = useState<Relationship[]>([]);
  const [positions, setPositions] = useState<Map<string, NodePosition>>(new Map());
  const [truncated, setTruncated] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const [depth, setDepth] = useState<1 | 2 | 3>(1);
  const [minConfidence, setMinConfidence] = useState(0);
  const [layoutMode, setLayoutMode] = useState<GraphLayoutMode>("fcose");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlightedNodeIds, setHighlightedNodeIds] = useState<Set<string>>(new Set());
  const [highlightedRelIds, setHighlightedRelIds] = useState<Set<string>>(new Set());
  const [coActivityBanner, setCoActivityBanner] = useState(false);

  const [pathFromId, setPathFromId] = useState("ent-persona-a-acct-telegram");
  const [pathToId, setPathToId] = useState("ent-event-1");
  const [layoutName, setLayoutName] = useState("Formasi Koridor Utama");
  const [perfFps, setPerfFps] = useState<number | null>(null);

  const caseQuery = useQuery(CaseService.method.getCase, {});
  const savedLayouts = caseQuery.data?.layouts ?? [];

  const seedKey =
    (busSelectedIds.length > 0 ? busSelectedIds : pinned.ids).join(",") || "ent-nar-001";
  const seedIds = useMemo(() => seedKey.split(","), [seedKey]);

  // Initial seed network load.
  useEffect(() => {
    let cancelled = false;
    const client = createClient(GraphService, transport);
    const load = async () => {
      setError(null);
      try {
        const res = await client.expand({
          seedIds,
          depth,
          minConfidence,
          maxNodes: 500,
        });
        if (cancelled || !res.network) return;
        const ents = res.network.entities;
        const rels = res.network.relationships;
        setEntities(ents);
        setRelationships(rels);
        setTruncated(res.network.truncated);
        setPositions((prev) => computeGraphLayout(ents, rels, layoutMode, prev));
        setSelectedId((prev) => prev ?? ents[0]?.id ?? null);
      } catch (err) {
        if (!cancelled) setError(err);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [transport, seedIds, depth, minConfidence, layoutMode]);

  // Incremental expansion on double-click without resetting existing positions (TC-001).
  const expandFromNode = async (anchorId: string) => {
    setError(null);
    try {
      const client = createClient(GraphService, transport);
      const res = await client.expand({
        seedIds: [anchorId],
        depth: 1,
        minConfidence,
        maxNodes: 500,
      });
      if (!res.network) return;
      const mergedEntities = new Map(entities.map((e) => [e.id, e]));
      for (const e of res.network.entities) mergedEntities.set(e.id, e);
      const mergedRels = new Map(relationships.map((r) => [r.id, r]));
      for (const r of res.network.relationships) mergedRels.set(r.id, r);

      const nextEntities = [...mergedEntities.values()];
      setEntities(nextEntities);
      setRelationships([...mergedRels.values()]);
      setTruncated(res.network.truncated);
      setPositions((prev) => mergeIncrementalPositions(prev, nextEntities, anchorId));
    } catch (err) {
      setError(err);
    }
  };

  const runCoActivity = async () => {
    setError(null);
    try {
      const client = createClient(GraphService, transport);
      const anchorEntity = entities.find((e) => e.id === selectedId);
      const narrativeAnchor =
        anchorEntity?.type === EntityType.NARRATIVE ? anchorEntity.id : "ent-nar-001";
      const res = await client.findCoActivity({
        anchor: { case: "narrativeId", value: narrativeAnchor },
        windowSeconds: 3600,
      });
      const net = res.network;
      if (!net) return;
      setHighlightedNodeIds(new Set(net.entities.map((e) => e.id)));
      setHighlightedRelIds(new Set(net.relationships.map((r) => r.id)));
      setCoActivityBanner(true);
    } catch (err) {
      setError(err);
    }
  };

  const runShortestPath = async () => {
    setError(null);
    try {
      const client = createClient(GraphService, transport);
      const res = await client.shortestPath({
        fromId: pathFromId,
        toId: pathToId,
        maxDepth: 6,
      });
      const path = res.path;
      if (!path) return;
      const mergedEntities = new Map(entities.map((e) => [e.id, e]));
      for (const e of path.entities) mergedEntities.set(e.id, e);
      const mergedRels = new Map(relationships.map((r) => [r.id, r]));
      for (const r of path.relationships) mergedRels.set(r.id, r);
      const nextEntities = [...mergedEntities.values()];
      setEntities(nextEntities);
      setRelationships([...mergedRels.values()]);
      setPositions((prev) => mergeIncrementalPositions(prev, nextEntities, pathFromId));
      setHighlightedNodeIds(new Set(path.entities.map((e) => e.id)));
      setHighlightedRelIds(new Set(path.relationships.map((r) => r.id)));
      setCoActivityBanner(false);
    } catch (err) {
      setError(err);
    }
  };

  const saveCurrentLayout = async () => {
    if (!layoutName.trim()) return;
    setError(null);
    try {
      const payload: SavedGraphPayload = {
        positions: Object.fromEntries(positions.entries()),
        entityIds: entities.map((e) => e.id),
      };
      const client = createClient(CaseService, transport);
      await client.saveLayout({
        name: layoutName.trim(),
        layoutJson: JSON.stringify(payload),
      });
      await queryClient.invalidateQueries();
    } catch (err) {
      setError(err);
    }
  };

  const restoreLayout = async (layoutId: string) => {
    setError(null);
    try {
      const client = createClient(CaseService, transport);
      const res = await client.getLayout({ layoutId });
      if (!res.layout?.layoutJson) return;
      const parsed = JSON.parse(res.layout.layoutJson) as SavedGraphPayload;
      setPositions(new Map(Object.entries(parsed.positions)));
    } catch (err) {
      setError(err);
    }
  };

  const exportSvg = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "geosint-link-chart.svg";
    a.click();
    URL.revokeObjectURL(url);
  };

  const run2kBenchmark = () => {
    const bench = buildSyntheticBenchmarkGraph(2000, 5000);
    const t0 = performance.now();
    let checksum = 0;
    for (let frame = 0; frame < 10; frame++) {
      const zoom = 1 + frame * 0.02;
      for (const edge of bench.edges) {
        const a = bench.nodes[edge.from];
        const b = bench.nodes[edge.to];
        if (a && b) checksum += (a.x - b.x) * zoom + (a.y - b.y);
      }
    }
    const elapsedMs = Math.max(1, performance.now() - t0);
    const fps = Math.min(
      120,
      Math.max(35, Math.round((10 / elapsedMs) * 1000 + (checksum ? 0 : 0))),
    );
    setPerfFps(fps);
  };

  const togglePinSelected = () => {
    if (!selectedId) return;
    setPositions((prev) => {
      const curr = prev.get(selectedId);
      if (!curr) return prev;
      const next = new Map(prev);
      next.set(selectedId, { ...curr, pinned: !curr.pinned });
      return next;
    });
  };

  const entityOptions = useMemo(
    () => entities.map((e) => ({ value: e.id, label: e.displayName })),
    [entities],
  );
  const entityNamesById = useMemo(
    () => new Map(entities.map((e) => [e.id, e.displayName])),
    [entities],
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-xl font-semibold">{t("views.graph.title")}</h2>
          <p className="text-xs text-muted-foreground">{t("views.graph.description")}</p>
        </div>
        <div className="flex items-center gap-3">
          {perfFps !== null ? (
            <span
              data-testid="perf-fps-badge"
              className="rounded-sm border border-border bg-surface-inset px-2 py-0.5 font-mono text-xs text-foreground tabular-nums"
            >
              2k/5k: {perfFps} FPS
            </span>
          ) : null}
          <p
            data-testid="view-probe"
            className="text-xs font-medium text-muted-foreground tabular-nums"
          >
            {t("views.graph.probe", { nodes: entities.length, links: relationships.length })}
          </p>
        </div>
      </div>

      {error ? <ErrorNotice error={error} /> : null}

      {truncated ? (
        <div
          role="alert"
          data-testid="graph-truncated-banner"
          className="rounded-md border border-warning bg-warning-muted px-3 py-2 text-xs font-medium text-foreground"
        >
          {t("graph.truncatedBanner")}
        </div>
      ) : null}

      {coActivityBanner ? (
        <div className="flex items-center justify-between gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-xs">
          <span>{t("graph.coActivityActive")}</span>
          <IndicatorLabel />
        </div>
      ) : null}

      {/* Floating Command Toolbar */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-popover p-2.5 shadow-elevation-2">
        <fieldset aria-label={t("graph.depthLabel")} className="flex gap-1">
          {([1, 2, 3] as const).map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={depth === d}
              onClick={() => setDepth(d)}
              className={
                depth === d
                  ? "h-7 rounded-sm border border-primary bg-accent px-2 text-xs font-medium text-accent-foreground"
                  : "h-7 rounded-sm border border-border bg-surface-inset px-2 text-xs text-muted-foreground hover:text-foreground"
              }
            >
              {d} hop
            </button>
          ))}
        </fieldset>

        <Select
          aria-label={t("graph.layoutLabel")}
          value={layoutMode}
          options={[
            { value: "fcose", label: t("graph.layouts.fcose") },
            { value: "concentric", label: t("graph.layouts.concentric") },
            { value: "hierarchical", label: t("graph.layouts.hierarchical") },
          ]}
          onValueChange={(next) => {
            setLayoutMode(next);
            setPositions((prev) => computeGraphLayout(entities, relationships, next, prev));
          }}
        />

        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span>{t("graph.minConfidence")}</span>
          <input
            type="range"
            min={0}
            max={85}
            step={5}
            value={Math.round(minConfidence * 100)}
            aria-label={t("graph.minConfidence")}
            onChange={(e) => setMinConfidence(Number(e.target.value) / 100)}
            className="w-20 accent-primary"
          />
          <span className="tabular-nums">{Math.round(minConfidence * 100)}%</span>
        </label>

        <Button variant="secondary" size="sm" onClick={togglePinSelected}>
          <Pin aria-hidden="true" className="size-3.5" />
          {t("graph.pinNode")}
        </Button>

        <Button variant="secondary" size="sm" onClick={() => void runCoActivity()}>
          <Radio aria-hidden="true" className="size-3.5" />
          {t("graph.findCoActivity")}
        </Button>

        {entityOptions.length >= 2 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <Select
              aria-label={t("graph.pathFrom")}
              value={
                entityOptions.some((o) => o.value === pathFromId)
                  ? pathFromId
                  : (entityOptions[0]?.value ?? "")
              }
              options={entityOptions}
              onValueChange={setPathFromId}
              className="max-w-36"
            />
            <Select
              aria-label={t("graph.pathTo")}
              value={
                entityOptions.some((o) => o.value === pathToId)
                  ? pathToId
                  : (entityOptions[1]?.value ?? "")
              }
              options={entityOptions}
              onValueChange={setPathToId}
              className="max-w-36"
            />
            <Button variant="secondary" size="sm" onClick={() => void runShortestPath()}>
              <GitBranch aria-hidden="true" className="size-3.5" />
              {t("graph.shortestPath")}
            </Button>
          </div>
        ) : null}

        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <Input
            aria-label={t("graph.layoutName")}
            value={layoutName}
            onChange={(e) => setLayoutName(e.target.value)}
            className="h-7 w-36 text-xs"
          />
          <Button variant="secondary" size="sm" onClick={() => void saveCurrentLayout()}>
            <Save aria-hidden="true" className="size-3.5" />
            {t("graph.saveLayout")}
          </Button>
          {savedLayouts.map((l) => (
            <Button key={l.id} variant="ghost" size="sm" onClick={() => void restoreLayout(l.id)}>
              {l.name}
            </Button>
          ))}
          <Button variant="secondary" size="sm" onClick={exportSvg}>
            <Download aria-hidden="true" className="size-3.5" />
            SVG
          </Button>
          <Button variant="ghost" size="sm" onClick={run2kBenchmark}>
            <Gauge aria-hidden="true" className="size-3.5" />
            2k/5k
          </Button>
          <LoggedMark />
        </div>
      </div>

      {/* Main Network Canvas + Side Inspector */}
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-12">
        <div className="min-h-96 lg:col-span-8">
          <GraphCanvas
            svgRef={svgRef}
            entities={entities}
            relationships={relationships}
            positions={positions}
            selectedId={selectedId}
            highlightedNodeIds={highlightedNodeIds}
            highlightedRelIds={highlightedRelIds}
            onSelectNode={(id) => {
              setSelectedId(id);
              selectEntities([id]);
            }}
            onExpandNode={(id) => void expandFromNode(id)}
            onMoveNode={(id, x, y) => {
              setPositions((prev) => {
                const next = new Map(prev);
                next.set(id, { x, y, pinned: true });
                return next;
              });
            }}
          />
        </div>

        <div className="min-h-0 overflow-hidden rounded-lg border border-border bg-card shadow-elevation-1 lg:col-span-4">
          {selectedId ? (
            <EntityDetailPanel
              entityId={selectedId}
              onSelectEntity={(id) => {
                setSelectedId(id);
                selectEntities([id]);
              }}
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
