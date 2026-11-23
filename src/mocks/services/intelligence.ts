import type { ConnectRouter } from "@connectrpc/connect";
import { IntelligenceService } from "@/gen/geosint/intelligence/v1/intelligence_pb";
import type { FixtureDb } from "../fixtures/build";
import type { MockGateway } from "../gateway";

// Registered so the service exists; every method answers Unimplemented until intel specs land.
export function registerIntelligence(
  router: ConnectRouter,
  _db: FixtureDb,
  _gw: MockGateway,
): void {
  router.service(IntelligenceService, {});
}
