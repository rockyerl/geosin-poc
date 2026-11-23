import { useQuery } from "@connectrpc/connect-query";
import { useTranslation } from "react-i18next";
import { ViewPlaceholder } from "@/components/view-placeholder";
import { GeoService } from "@/gen/geosint/geo/v1/geo_pb";

export function MapView() {
  const { t } = useTranslation();
  const query = useQuery(GeoService.method.listEvents, { page: { pageSize: 100 } });

  return (
    <ViewPlaceholder
      titleKey="views.map.title"
      descriptionKey="views.map.description"
      query={{
        isPending: query.isPending,
        error: query.error,
        data: query.data ? t("views.map.probe", { count: query.data.events.length }) : undefined,
      }}
    />
  );
}
