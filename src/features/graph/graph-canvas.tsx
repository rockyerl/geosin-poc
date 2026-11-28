import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { type Entity, EntityType, type Relationship } from "@/gen/geosint/entity/v1/entity_pb";
import { GRAPH_HEIGHT, GRAPH_WIDTH, type NodePosition } from "./graph-layout";

function entityColorVar(type: EntityType): string {
  switch (type) {
    case EntityType.PERSON:
      return "var(--entity-person)";
    case EntityType.ACCOUNT:
      return "var(--entity-account)";
    case EntityType.DEVICE:
      return "var(--entity-device)";
    case EntityType.LOCATION:
      return "var(--entity-location)";
    case EntityType.EVENT:
      return "var(--entity-event)";
    case EntityType.MEDIA:
      return "var(--entity-media)";
    case EntityType.NARRATIVE:
      return "var(--entity-narrative)";
    default:
      return "var(--muted-foreground)";
  }
}

// Distinct shape per entity type so encoding is never colour alone (data-viz.md).
function NodeShape({ type, fill, stroke }: { type: EntityType; fill: string; stroke: string }) {
  switch (type) {
    case EntityType.PERSON:
      return <circle r="15" fill={fill} stroke={stroke} strokeWidth="2.5" />;
    case EntityType.ACCOUNT:
      return (
        <rect
          x="-15"
          y="-12"
          width="30"
          height="24"
          rx="5"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.5"
        />
      );
    case EntityType.DEVICE:
      return (
        <polygon points="0,-16 16,0 0,16 -16,0" fill={fill} stroke={stroke} strokeWidth="2.5" />
      );
    case EntityType.LOCATION:
      return <polygon points="0,-16 15,12 -15,12" fill={fill} stroke={stroke} strokeWidth="2.5" />;
    case EntityType.EVENT:
      return (
        <polygon
          points="0,-16 5,-5 16,-4 8,4 10,15 0,9 -10,15 -8,4 -16,-4 -5,-5"
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
        />
      );
    case EntityType.NARRATIVE:
      return (
        <polygon
          points="-9,-15 9,-15 17,0 9,15 -9,15 -17,0"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.5"
        />
      );
    default:
      return (
        <rect
          x="-14"
          y="-11"
          width="28"
          height="22"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.5"
        />
      );
  }
}

export interface GraphCanvasProps {
  svgRef: React.RefObject<SVGSVGElement | null>;
  entities: readonly Entity[];
  relationships: readonly Relationship[];
  positions: ReadonlyMap<string, NodePosition>;
  selectedId: string | null;
  highlightedNodeIds: ReadonlySet<string>;
  highlightedRelIds: ReadonlySet<string>;
  onSelectNode: (entityId: string) => void;
  onExpandNode: (entityId: string) => void;
  onMoveNode: (entityId: string, x: number, y: number) => void;
}

export function GraphCanvas({
  svgRef,
  entities,
  relationships,
  positions,
  selectedId,
  highlightedNodeIds,
  highlightedRelIds,
  onSelectNode,
  onExpandNode,
  onMoveNode,
}: GraphCanvasProps) {
  const { t } = useTranslation();
  const draggingId = useRef<string | null>(null);

  const hasFocusHighlight = highlightedNodeIds.size > 0 || selectedId !== null;
  const activeNeighbours = new Set<string>(highlightedNodeIds);
  if (selectedId) {
    activeNeighbours.add(selectedId);
    for (const r of relationships) {
      if (r.fromId === selectedId) activeNeighbours.add(r.toId);
      if (r.toId === selectedId) activeNeighbours.add(r.fromId);
    }
  }

  return (
    <div className="relative size-full overflow-hidden rounded-lg border border-border bg-surface-inset select-none">
      <svg
        ref={svgRef}
        data-testid="link-chart-canvas"
        viewBox={`0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`}
        aria-label={t("graph.canvasAria")}
        onPointerMove={(e) => {
          const id = draggingId.current;
          const svg = svgRef.current;
          if (!id || !svg) return;
          const rect = svg.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / (rect.width || GRAPH_WIDTH)) * GRAPH_WIDTH;
          const y = ((e.clientY - rect.top) / (rect.height || GRAPH_HEIGHT)) * GRAPH_HEIGHT;
          onMoveNode(
            id,
            Math.round(Math.max(40, Math.min(GRAPH_WIDTH - 40, x))),
            Math.round(Math.max(40, Math.min(GRAPH_HEIGHT - 40, y))),
          );
        }}
        onPointerUp={() => {
          draggingId.current = null;
        }}
        className="size-full"
      >
        {/* Edges styled by confidence band and highlight state */}
        {relationships.map((rel) => {
          const from = positions.get(rel.fromId);
          const to = positions.get(rel.toId);
          if (!from || !to) return null;
          const score = rel.confidence?.score ?? 0.5;
          const isHighlighted = highlightedRelIds.has(rel.id);
          const stroke = isHighlighted
            ? "var(--highlight)"
            : score >= 0.8
              ? "var(--confidence-high)"
              : score >= 0.5
                ? "var(--confidence-medium)"
                : "var(--confidence-low)";
          const width = isHighlighted ? 3 : score >= 0.8 ? 2 : score >= 0.5 ? 1.5 : 1;
          const dimmed =
            hasFocusHighlight &&
            !isHighlighted &&
            !(activeNeighbours.has(rel.fromId) && activeNeighbours.has(rel.toId));

          return (
            <line
              key={rel.id}
              data-testid={isHighlighted ? "highlighted-edge" : "graph-edge"}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={stroke}
              strokeWidth={width}
              strokeDasharray={score < 0.5 ? "4 4" : undefined}
              strokeOpacity={dimmed ? 0.22 : score < 0.5 ? 0.6 : 0.88}
            />
          );
        })}

        {/* Nodes with shape + colour + Condensed label halo */}
        {entities.map((entity) => {
          const pos = positions.get(entity.id) ?? { x: GRAPH_WIDTH / 2, y: GRAPH_HEIGHT / 2 };
          const isSelected = entity.id === selectedId;
          const isHighlighted = highlightedNodeIds.has(entity.id);
          const dimmed = hasFocusHighlight && !activeNeighbours.has(entity.id);
          const stroke = isSelected || isHighlighted ? "var(--highlight)" : "var(--background)";

          return (
            // biome-ignore lint/a11y/useSemanticElements: SVG <g> group cannot be replaced by HTML <button>
            <g
              key={entity.id}
              data-testid={`graph-node-${entity.id}`}
              data-x={pos.x}
              data-y={pos.y}
              role="button"
              tabIndex={0}
              aria-label={entity.displayName}
              transform={`translate(${pos.x}, ${pos.y})`}
              opacity={dimmed ? 0.35 : 1}
              onPointerDown={() => {
                draggingId.current = entity.id;
              }}
              onClick={() => onSelectNode(entity.id)}
              onDoubleClick={() => onExpandNode(entity.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  onSelectNode(entity.id);
                } else if (e.key === " ") {
                  e.preventDefault();
                  onExpandNode(entity.id);
                }
              }}
              className="cursor-pointer"
            >
              {isSelected || isHighlighted ? (
                <circle r="21" fill="none" stroke="var(--highlight)" strokeWidth="2" />
              ) : null}
              <NodeShape type={entity.type} fill={entityColorVar(entity.type)} stroke={stroke} />
              <text
                y="28"
                textAnchor="middle"
                fill="var(--foreground)"
                stroke="var(--background)"
                strokeWidth="3"
                paintOrder="stroke"
                fontSize="11"
                fontFamily="var(--font-condensed)"
                fontWeight="600"
              >
                {entity.displayName.length > 26
                  ? `${entity.displayName.slice(0, 25)}…`
                  : entity.displayName}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Visual Encoding Legend (data-viz.md) */}
      <div
        data-testid="graph-legend"
        className="pointer-events-none absolute bottom-2 left-2 flex flex-wrap items-center gap-3 rounded-md border border-border bg-card/95 px-2.5 py-1 text-xs text-muted-foreground shadow-elevation-1"
      >
        <span>{t("graph.legendHint")}</span>
        <span>·</span>
        <span>{t("graph.legendDashed")}</span>
      </div>
    </div>
  );
}
