import { ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router";
import { useCaseSession } from "@/lib/case-session";
import { EntityDetailPanel } from "./entity-detail-panel";

export function EntityDetailRoute() {
  const { t } = useTranslation();
  const { entityId } = useParams();
  const caseId = useCaseSession((s) => s.caseId);

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div>
        <Link
          to={caseId ? `/cases/${caseId}/search` : "/cases"}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          {t("entity.detail.backToSearch")}
        </Link>
      </div>
      <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-border bg-card shadow-elevation-1">
        {entityId ? <EntityDetailPanel entityId={entityId} /> : null}
      </div>
    </div>
  );
}
