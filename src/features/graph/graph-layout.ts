import { type Entity, EntityType, type Relationship } from "@/gen/geosint/entity/v1/entity_pb";

export type GraphLayoutMode = "fcose" | "concentric" | "hierarchical";

export interface NodePosition {
  x: number;
  y: number;
  pinned?: boolean;
}

export const GRAPH_WIDTH = 920;
export const GRAPH_HEIGHT = 580;

const HIERARCHY_ROW: Record<EntityType, number> = {
  [EntityType.NARRATIVE]: 0,
  [EntityType.MEDIA]: 1,
  [EntityType.EVENT]: 1,
  [EntityType.ACCOUNT]: 2,
  [EntityType.DEVICE]: 3,
  [EntityType.PERSON]: 4,
  [EntityType.LOCATION]: 4,
  [EntityType.UNSPECIFIED]: 2,
};

// Computes deterministic node positions for fcose (force-directed), concentric, or hierarchical modes.
export function computeGraphLayout(
  entities: readonly Entity[],
  relationships: readonly Relationship[],
  mode: GraphLayoutMode,
  existing?: ReadonlyMap<string, NodePosition>,
): Map<string, NodePosition> {
  const result = new Map<string, NodePosition>();
  if (entities.length === 0) return result;

  const cx = GRAPH_WIDTH / 2;
  const cy = GRAPH_HEIGHT / 2;

  if (mode === "concentric") {
    const degree = new Map<string, number>();
    for (const r of relationships) {
      degree.set(r.fromId, (degree.get(r.fromId) ?? 0) + 1);
      degree.set(r.toId, (degree.get(r.toId) ?? 0) + 1);
    }
    const sorted = [...entities].sort((a, b) => (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0));
    sorted.forEach((entity, i) => {
      const prev = existing?.get(entity.id);
      if (prev?.pinned) {
        result.set(entity.id, prev);
        return;
      }
      if (i === 0) {
        result.set(entity.id, { x: cx, y: cy });
        return;
      }
      const ring = i <= 6 ? 1 : 2;
      const ringRadius = ring === 1 ? 145 : 245;
      const itemsInRing = ring === 1 ? Math.min(6, sorted.length - 1) : sorted.length - 7;
      const idxInRing = ring === 1 ? i - 1 : i - 7;
      const angle = (2 * Math.PI * idxInRing) / Math.max(1, itemsInRing) - Math.PI / 2;
      result.set(entity.id, {
        x: Math.round(cx + Math.cos(angle) * ringRadius),
        y: Math.round(cy + Math.sin(angle) * ringRadius),
      });
    });
    return result;
  }

  if (mode === "hierarchical") {
    const byRow = new Map<number, Entity[]>();
    for (const entity of entities) {
      const row = HIERARCHY_ROW[entity.type] ?? 2;
      const list = byRow.get(row) ?? [];
      list.push(entity);
      byRow.set(row, list);
    }
    for (const [row, rowEntities] of byRow.entries()) {
      const y = 75 + row * 108;
      rowEntities.forEach((entity, idx) => {
        const prev = existing?.get(entity.id);
        if (prev?.pinned) {
          result.set(entity.id, prev);
          return;
        }
        const x = ((idx + 1) / (rowEntities.length + 1)) * GRAPH_WIDTH;
        result.set(entity.id, { x: Math.round(x), y });
      });
    }
    return result;
  }

  // Deterministic force-directed (fcose-style inverse-square repulsion + spring attraction + label anti-overlap)
  const pos = entities.map((e, i) => {
    const prev = existing?.get(e.id);
    if (prev?.pinned) return { id: e.id, x: prev.x, y: prev.y, pinned: true };
    const angle = (2 * Math.PI * i) / entities.length - Math.PI / 2;
    const rx = GRAPH_WIDTH * (i % 2 === 0 ? 0.31 : 0.2);
    const ry = GRAPH_HEIGHT * (i % 2 === 0 ? 0.31 : 0.2);
    return {
      id: e.id,
      x: cx + Math.cos(angle) * rx,
      y: cy + Math.sin(angle) * ry,
      pinned: false,
    };
  });
  const idxById = new Map(pos.map((p, i) => [p.id, i]));

  for (let iter = 0; iter < 72; iter++) {
    const cooling = 1 - (iter / 72) * 0.72;
    const dx = Array.from({ length: pos.length }, () => 0);
    const dy = Array.from({ length: pos.length }, () => 0);

    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        const a = pos[i];
        const b = pos[j];
        if (!a || !b) continue;
        const vx = a.x - b.x;
        const vy = a.y - b.y;
        const dist = Math.max(12, Math.hypot(vx, vy));
        const repulse = Math.min(20, 155_000 / (dist * dist));
        const fx = (vx / dist) * repulse;
        const fy = (vy / dist) * repulse;
        dx[i] = (dx[i] ?? 0) + fx;
        dy[i] = (dy[i] ?? 0) + fy;
        dx[j] = (dx[j] ?? 0) - fx;
        dy[j] = (dy[j] ?? 0) - fy;
      }
    }

    for (const rel of relationships) {
      const ia = idxById.get(rel.fromId);
      const ib = idxById.get(rel.toId);
      if (ia === undefined || ib === undefined) continue;
      const a = pos[ia];
      const b = pos[ib];
      if (!a || !b) continue;
      const vx = b.x - a.x;
      const vy = b.y - a.y;
      const dist = Math.max(1, Math.hypot(vx, vy));
      const pull = (dist - 132) * 0.065;
      dx[ia] = (dx[ia] ?? 0) + (vx / dist) * pull;
      dy[ia] = (dy[ia] ?? 0) + (vy / dist) * pull;
      dx[ib] = (dx[ib] ?? 0) - (vx / dist) * pull;
      dy[ib] = (dy[ib] ?? 0) - (vy / dist) * pull;
    }

    for (let i = 0; i < pos.length; i++) {
      const p = pos[i];
      if (!p || p.pinned) continue;
      const stepX = Math.max(-22, Math.min(22, ((dx[i] ?? 0) + (cx - p.x) * 0.05) * cooling));
      const stepY = Math.max(-22, Math.min(22, ((dy[i] ?? 0) + (cy - p.y) * 0.06) * cooling));
      p.x = Math.max(96, Math.min(GRAPH_WIDTH - 96, p.x + stepX));
      p.y = Math.max(52, Math.min(GRAPH_HEIGHT - 60, p.y + stepY));
    }
  }

  // Final label-box separation relaxation so two node labels never collide.
  for (let pass = 0; pass < 18; pass++) {
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 1; j < pos.length; j++) {
        const a = pos[i];
        const b = pos[j];
        if (!a || !b) continue;
        const ox = 126 - Math.abs(a.x - b.x);
        const oy = 62 - Math.abs(a.y - b.y);
        if (ox > 0 && oy > 0) {
          const sx = a.x >= b.x ? 1 : -1;
          const sy = a.y >= b.y ? 1 : -1;
          if (ox < oy) {
            if (!a.pinned) a.x = Math.max(96, Math.min(GRAPH_WIDTH - 96, a.x + sx * (ox * 0.55)));
            if (!b.pinned) b.x = Math.max(96, Math.min(GRAPH_WIDTH - 96, b.x - sx * (ox * 0.55)));
          } else {
            if (!a.pinned) a.y = Math.max(52, Math.min(GRAPH_HEIGHT - 60, a.y + sy * (oy * 0.55)));
            if (!b.pinned) b.y = Math.max(52, Math.min(GRAPH_HEIGHT - 60, b.y - sy * (oy * 0.55)));
          }
        }
      }
    }
  }

  for (const p of pos) {
    result.set(p.id, { x: Math.round(p.x), y: Math.round(p.y), pinned: p.pinned });
  }
  return result;
}

// Incremental merge for double-click Expand: keeps every existing node's exact position (TC-001)
// and places newly discovered neighbours in an open orbit around their anchor.
export function mergeIncrementalPositions(
  current: ReadonlyMap<string, NodePosition>,
  allEntities: readonly Entity[],
  anchorId: string,
): Map<string, NodePosition> {
  const next = new Map(current);
  const anchor = current.get(anchorId) ?? { x: GRAPH_WIDTH / 2, y: GRAPH_HEIGHT / 2 };
  const added = allEntities.filter((e) => !next.has(e.id));

  added.forEach((entity, i) => {
    let placed: NodePosition | null = null;
    for (let attempt = 0; attempt < 16; attempt++) {
      const angle = (2 * Math.PI * (i + attempt * 0.45)) / Math.max(1, added.length);
      const radius = 110 + Math.floor(attempt / 4) * 38;
      const cx = Math.round(
        Math.max(96, Math.min(GRAPH_WIDTH - 96, anchor.x + Math.cos(angle) * radius)),
      );
      const cy = Math.round(
        Math.max(52, Math.min(GRAPH_HEIGHT - 60, anchor.y + Math.sin(angle) * radius)),
      );
      const collides = [...next.values()].some(
        (other) => Math.abs(other.x - cx) < 110 && Math.abs(other.y - cy) < 56,
      );
      if (!collides) {
        placed = { x: cx, y: cy };
        break;
      }
    }
    next.set(
      entity.id,
      placed ?? {
        x: Math.round(Math.max(96, Math.min(GRAPH_WIDTH - 96, anchor.x + (i + 1) * 45))),
        y: Math.round(Math.max(52, Math.min(GRAPH_HEIGHT - 60, anchor.y + 72))),
      },
    );
  });

  return next;
}

// Generates a deterministic 2,000-node / 5,000-edge synthetic graph for Spec 003 FR-009 / TC-005.
export function buildSyntheticBenchmarkGraph(nodeCount = 2000, edgeCount = 5000) {
  const nodes = Array.from({ length: nodeCount }, (_, i) => {
    const angle = i * 0.35;
    const radius = 20 + Math.sqrt(i) * 14;
    return {
      id: `perf-node-${i}`,
      x: GRAPH_WIDTH / 2 + Math.cos(angle) * (radius % (GRAPH_WIDTH * 0.45)),
      y: GRAPH_HEIGHT / 2 + Math.sin(angle) * (radius % (GRAPH_HEIGHT * 0.45)),
    };
  });
  const edges = Array.from({ length: edgeCount }, (_, i) => ({
    from: i % nodeCount,
    to: (i * 7 + 13) % nodeCount,
  }));
  return { nodes, edges };
}
