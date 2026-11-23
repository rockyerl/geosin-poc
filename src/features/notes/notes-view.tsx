import { useQuery } from "@connectrpc/connect-query";
import { useTranslation } from "react-i18next";
import { ViewPlaceholder } from "@/components/view-placeholder";
import { CaseService } from "@/gen/geosint/cases/v1/cases_pb";

export function NotesView() {
  const { t } = useTranslation();
  const query = useQuery(CaseService.method.getCase, {});

  return (
    <ViewPlaceholder
      titleKey="views.notes.title"
      descriptionKey="views.notes.description"
      query={{
        isPending: query.isPending,
        error: query.error,
        data: query.data ? t("views.notes.probe", { count: query.data.notes.length }) : undefined,
      }}
    />
  );
}
