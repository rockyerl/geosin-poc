import { useQuery } from "@connectrpc/connect-query";
import { useTranslation } from "react-i18next";
import { ViewPlaceholder } from "@/components/view-placeholder";
import { RecordsService } from "@/gen/geosint/records/v1/records_pb";

export function SourcesView() {
  const { t } = useTranslation();
  const query = useQuery(RecordsService.method.getSourceModes, {});

  return (
    <ViewPlaceholder
      titleKey="views.sources.title"
      descriptionKey="views.sources.description"
      query={{
        isPending: query.isPending,
        error: query.error,
        data: query.data ? t("views.sources.probe", { count: query.data.modes.length }) : undefined,
      }}
    />
  );
}
