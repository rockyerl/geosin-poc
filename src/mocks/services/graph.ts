import { Code, type ConnectRouter } from "@connectrpc/connect";
import { EntityType, type Relationship, RelationshipType } from "@/gen/geosint/entity/v1/entity_pb";
import { GraphService } from "@/gen/geosint/graph/v1/graph_pb";
import type { FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";

export function registerGraph(router: ConnectRouter, db: FixtureDb, gw: MockGateway): void {
  router.service(GraphService, {
    expand(req) {
      gw.check(req.ctx, {}, db);
      const depth = req.depth || 1;
      if (depth < 1 || depth > 3) {
        throw gw.error(Code.InvalidArgument, "depth must be between 1 and 3");
      }
      const allowedTypes = req.types.length > 0 ? new Set(req.types) : null;
      const minConf = req.minConfidence || 0;
      const maxNodes = req.maxNodes > 0 ? Math.min(2000, req.maxNodes) : 500;

      const visitedIds = new Set<string>(req.seedIds);
      let frontier = new Set<string>(req.seedIds);
      const collectedRelIds = new Set<string>();
      const collectedRels: Relationship[] = [];

      for (let step = 0; step < depth; step++) {
        if (frontier.size === 0) break;
        const nextFrontier = new Set<string>();
        for (const rel of db.relationships) {
          if (allowedTypes && !allowedTypes.has(rel.type)) continue;
          if ((rel.confidence?.score ?? 0) < minConf) continue;
          const touchesFrom = frontier.has(rel.fromId);
          const touchesTo = frontier.has(rel.toId);
          if (!touchesFrom && !touchesTo) continue;

          if (!collectedRelIds.has(rel.id)) {
            collectedRelIds.add(rel.id);
            collectedRels.push(rel);
          }
          if (!visitedIds.has(rel.fromId)) {
            visitedIds.add(rel.fromId);
            nextFrontier.add(rel.fromId);
          }
          if (!visitedIds.has(rel.toId)) {
            visitedIds.add(rel.toId);
            nextFrontier.add(rel.toId);
          }
        }
        frontier = nextFrontier;
      }

      const allEntities = db.entities.filter((e) => visitedIds.has(e.id));
      const truncated = allEntities.length > maxNodes;
      const entities = truncated ? allEntities.slice(0, maxNodes) : allEntities;
      const entityIdSet = new Set(entities.map((e) => e.id));
      const relationships = collectedRels.filter(
        (r) => entityIdSet.has(r.fromId) && entityIdSet.has(r.toId),
      );

      return { network: { entities, relationships, truncated } };
    },

    findCoActivity(req) {
      gw.check(req.ctx, {}, db);
      const anchorVal = req.anchor.value ?? "ent-nar-001";
      let anchorEntityIds = new Set<string>([anchorVal]);

      if (req.anchor.case === "contentHash") {
        anchorEntityIds = new Set(
          db.entities
            .filter((e) => e.attrs.content_sha256 === anchorVal || e.attrs.simhash64 === anchorVal)
            .map((e) => e.id),
        );
      }

      const sharers = new Set<string>();
      const relationships: Relationship[] = [];
      for (const rel of db.relationships) {
        if (
          rel.type === RelationshipType.SHARES_CONTENT &&
          (anchorEntityIds.has(rel.toId) || anchorEntityIds.has(rel.fromId))
        ) {
          sharers.add(rel.fromId);
          sharers.add(rel.toId);
          relationships.push(rel);
        }
      }

      for (const rel of db.relationships) {
        if (
          rel.type === RelationshipType.CO_ACTIVE_WITH &&
          sharers.has(rel.fromId) &&
          sharers.has(rel.toId)
        ) {
          relationships.push(rel);
        }
      }

      const entities = db.entities.filter(
        (e) =>
          sharers.has(e.id) &&
          (e.type === EntityType.ACCOUNT ||
            e.type === EntityType.NARRATIVE ||
            e.type === EntityType.MEDIA),
      );

      return { network: { entities, relationships, truncated: false } };
    },

    shortestPath(req) {
      gw.check(req.ctx, {}, db);
      if (!req.fromId || !req.toId) {
        throw gw.error(Code.InvalidArgument, "fromId and toId are required");
      }
      const maxDepth = req.maxDepth > 0 ? req.maxDepth : 6;
      if (req.fromId === req.toId) {
        const single = db.entities.filter((e) => e.id === req.fromId);
        return { path: { entities: single, relationships: [], truncated: false } };
      }

      const adj = new Map<string, { peer: string; rel: Relationship }[]>();
      for (const rel of db.relationships) {
        const fromList = adj.get(rel.fromId) ?? [];
        fromList.push({ peer: rel.toId, rel });
        adj.set(rel.fromId, fromList);

        const toList = adj.get(rel.toId) ?? [];
        toList.push({ peer: rel.fromId, rel });
        adj.set(rel.toId, toList);
      }

      const parent = new Map<string, { prev: string; rel: Relationship }>();
      const depthById = new Map<string, number>([[req.fromId, 0]]);
      const queue: string[] = [req.fromId];
      let found = false;

      while (queue.length > 0) {
        const curr = queue.shift();
        if (!curr) break;
        const d = depthById.get(curr) ?? 0;
        if (d >= maxDepth) continue;

        for (const edge of adj.get(curr) ?? []) {
          if (depthById.has(edge.peer)) continue;
          depthById.set(edge.peer, d + 1);
          parent.set(edge.peer, { prev: curr, rel: edge.rel });
          if (edge.peer === req.toId) {
            found = true;
            break;
          }
          queue.push(edge.peer);
        }
        if (found) break;
      }

      if (!found) {
        return { path: { entities: [], relationships: [], truncated: false } };
      }

      const pathIds = new Set<string>([req.toId]);
      const pathRels: Relationship[] = [];
      let cursor = req.toId;
      while (cursor !== req.fromId) {
        const step = parent.get(cursor);
        if (!step) break;
        pathRels.push(step.rel);
        pathIds.add(step.prev);
        cursor = step.prev;
      }

      return {
        path: {
          entities: db.entities.filter((e) => pathIds.has(e.id)),
          relationships: pathRels.reverse(),
          truncated: false,
        },
      };
    },
  });
}
