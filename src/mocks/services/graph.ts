import type { ConnectRouter } from "@connectrpc/connect";
import { GraphService } from "@/gen/geosint/graph/v1/graph_pb";
import type { FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";

export function registerGraph(router: ConnectRouter, db: FixtureDb, gw: MockGateway): void {
  router.service(GraphService, {
    expand(req) {
      gw.check(req.ctx, {}, db);
      const seeds = new Set(req.seedIds);
      const relationships = db.relationships.filter(
        (r) => seeds.has(r.fromId) || seeds.has(r.toId),
      );
      const ids = new Set(seeds);
      for (const r of relationships) {
        ids.add(r.fromId);
        ids.add(r.toId);
      }
      const entities = db.entities.filter((e) => ids.has(e.id));
      return { network: { entities, relationships, truncated: false } };
    },
  });
}
