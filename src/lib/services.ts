import { AuditService } from "@/gen/geosint/audit/v1/audit_pb";
import { CaseService } from "@/gen/geosint/cases/v1/cases_pb";
import { EntityService } from "@/gen/geosint/entity/v1/entity_pb";
import { GeoService } from "@/gen/geosint/geo/v1/geo_pb";
import { GraphService } from "@/gen/geosint/graph/v1/graph_pb";
import { IntelligenceService } from "@/gen/geosint/intelligence/v1/intelligence_pb";
import { JobService } from "@/gen/geosint/jobs/v1/jobs_pb";
import { RecordsService } from "@/gen/geosint/records/v1/records_pb";
import { TimelineService } from "@/gen/geosint/timeline/v1/timeline_pb";

// Every gateway-facing service. The single list used by the mocks and the TC-003 interceptor test.
export const GATEWAY_SERVICES = [
  EntityService,
  GraphService,
  TimelineService,
  CaseService,
  AuditService,
  JobService,
  IntelligenceService,
  GeoService,
  RecordsService,
] as const;
