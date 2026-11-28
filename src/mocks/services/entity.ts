import { Code, type ConnectRouter } from "@connectrpc/connect";
import { EntityService } from "@/gen/geosint/entity/v1/entity_pb";
import type { FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";

export function registerEntity(router: ConnectRouter, db: FixtureDb, gw: MockGateway): void {
  router.service(EntityService, {
    async *searchEntities(req) {
      gw.check(req.ctx, {}, db);
      const query = req.query.trim().toLowerCase();
      const allowedTypes = req.types.length > 0 ? new Set(req.types) : null;
      const limit = req.page?.pageSize || 500;
      let sent = 0;
      for (const entity of db.entities) {
        if (sent >= limit) return;
        if (allowedTypes && !allowedTypes.has(entity.type)) continue;
        if (query !== "") {
          const haystacks = [
            entity.displayName,
            entity.id,
            entity.attrs.analyst_label ?? "",
            entity.attrs.handle ?? "",
            entity.attrs.platform ?? "",
            entity.attrs.topic_cluster ?? "",
            entity.attrs.simhash64 ?? "",
          ];
          if (!haystacks.some((h) => h.toLowerCase().includes(query))) continue;
        }
        sent++;
        yield { entity, relevance: 1 };
      }
    },

    getEntity(req) {
      gw.check(req.ctx, {}, db);
      const entity = db.entities.find((e) => e.id === req.id);
      if (!entity) throw gw.error(Code.NotFound, "entity not found");
      return {
        entity,
        relationships: db.relationships.filter((r) => r.fromId === req.id || r.toId === req.id),
      };
    },
  });
}
