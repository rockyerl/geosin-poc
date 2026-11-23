import { createRouterTransport, type Interceptor, type Transport } from "@connectrpc/connect";
import type { AuthSession } from "@/lib/auth/types";
import { buildFixtureDb } from "./fixtures/build";
import { parsePersonaManifest } from "./fixtures/personas";
import manifestJson from "./fixtures/personas.json";
import { createMockGateway } from "./gateway";
import { registerAudit } from "./services/audit";
import { registerCase } from "./services/case";
import { registerEntity } from "./services/entity";
import { registerGeo } from "./services/geo";
import { registerGraph } from "./services/graph";
import { registerIntelligence } from "./services/intelligence";
import { registerJob } from "./services/job";
import { registerRecords } from "./services/records";
import { registerTimeline } from "./services/timeline";

// The real interceptors run in mock mode too, so the case context holds end to end (TC-003).
export function createMockTransport(
  interceptors: Interceptor[],
  getSession: () => AuthSession | null,
): Transport {
  const db = buildFixtureDb(parsePersonaManifest(manifestJson));
  const gw = createMockGateway(getSession);

  return createRouterTransport(
    (router) => {
      registerEntity(router, db, gw);
      registerGraph(router, db, gw);
      registerTimeline(router, db, gw);
      registerCase(router, db, gw);
      registerAudit(router, db, gw);
      registerJob(router, db, gw);
      registerIntelligence(router, db, gw);
      registerGeo(router, db, gw);
      registerRecords(router, db, gw);
    },
    { transport: { interceptors } },
  );
}
