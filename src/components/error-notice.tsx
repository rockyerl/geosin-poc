import { TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toFriendlyError } from "@/lib/errors";

// Friendly message plus the gateway request ID, so support can find the audit record (TC-007).
export function ErrorNotice({ error }: { error: unknown }) {
  const { t } = useTranslation();
  const friendly = toFriendlyError(error);

  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-md border border-destructive bg-card p-3 text-sm"
    >
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="grid min-w-0 gap-1">
        <p>{t(friendly.messageKey)}</p>
        {friendly.requestId ? (
          <p className="text-xs text-muted-foreground">
            {t("errors.requestId")}{" "}
            <span className="font-mono text-xs select-all">{friendly.requestId}</span>
          </p>
        ) : null}
      </div>
    </div>
  );
}
