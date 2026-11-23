import type { ConnectRouter } from "@connectrpc/connect";
import { GeoService } from "@/gen/geosint/geo/v1/geo_pb";
import type { FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";

export function registerGeo(router: ConnectRouter, db: FixtureDb, gw: MockGateway): void {
  router.service(GeoService, {
    listEvents(req) {
      gw.check(req.ctx, {}, db);
      return { events: db.geoEvents };
    },
  });
}
