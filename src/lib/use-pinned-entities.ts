import { useQuery } from "@connectrpc/connect-query";
import { CaseService } from "@/gen/geosint/cases/v1/cases_pb";

// Shared by the graph and timeline views; features must not import each other.
export function usePinnedEntityIds() {
  const query = useQuery(CaseService.method.getCase, {});
  const ids = query.data?.pins.map((p) => p.entityId) ?? [];
  return { ...query, ids };
}
