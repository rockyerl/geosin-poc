import { useQuery } from "@connectrpc/connect-query";
import { useTranslation } from "react-i18next";
import { ViewPlaceholder } from "@/components/view-placeholder";
import { AuditService } from "@/gen/geosint/audit/v1/audit_pb";
import { useCaseSession } from "@/lib/case-session";

export function AuditView() {
  const { t } = useTranslation();
  const caseId = useCaseSession((s) => s.caseId) ?? "";
  const query = useQuery(AuditService.method.listAuditRecords, { filterCaseId: caseId });

  return (
    <ViewPlaceholder
      titleKey="views.audit.title"
      descriptionKey="views.audit.description"
      query={{
        isPending: query.isPending,
        error: query.error,
        data: query.data ? t("views.audit.probe", { count: query.data.records.length }) : undefined,
      }}
    />
  );
}
