import { useQuery } from "@connectrpc/connect-query";
import { useTranslation } from "react-i18next";
import { ViewPlaceholder } from "@/components/view-placeholder";
import { GraphService } from "@/gen/geosint/graph/v1/graph_pb";
import { usePinnedEntityIds } from "@/lib/use-pinned-entities";

export function GraphView() {
  const { t } = useTranslation();
  const pinned = usePinnedEntityIds();
  const query = useQuery(
    GraphService.method.expand,
    { seedIds: pinned.ids, depth: 1 },
    { enabled: pinned.ids.length > 0 },
  );
  const network = query.data?.network;

  return (
    <ViewPlaceholder
      titleKey="views.graph.title"
      descriptionKey="views.graph.description"
      query={{
        isPending: pinned.isPending || (pinned.ids.length > 0 && query.isPending),
        error: pinned.error ?? query.error,
        data: network
          ? t("views.graph.probe", {
              nodes: network.entities.length,
              links: network.relationships.length,
            })
          : undefined,
      }}
    />
  );
}
