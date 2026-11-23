import { createClient } from "@connectrpc/connect";
import { useTransport } from "@connectrpc/connect-query";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ViewPlaceholder } from "@/components/view-placeholder";
import { EntityService } from "@/gen/geosint/entity/v1/entity_pb";

export function SearchView() {
  const { t } = useTranslation();
  const transport = useTransport();
  const query = useQuery({
    queryKey: ["entity", "search-probe"],
    queryFn: async () => {
      const client = createClient(EntityService, transport);
      let count = 0;
      // Server stream: counted as it arrives; ctx is added by the interceptor.
      for await (const _ of client.searchEntities({ query: "", page: { pageSize: 500 } })) {
        count++;
      }
      return count;
    },
  });

  return (
    <ViewPlaceholder
      titleKey="views.search.title"
      descriptionKey="views.search.description"
      query={{
        isPending: query.isPending,
        error: query.error,
        data: query.data ? t("views.search.probe", { count: query.data }) : undefined,
      }}
    />
  );
}
