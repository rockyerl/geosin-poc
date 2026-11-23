import { useQuery } from "@connectrpc/connect-query";
import { FlaskConical } from "lucide-react";
import { useTranslation } from "react-i18next";
import { RecordsService, SourceMode } from "@/gen/geosint/records/v1/records_pb";

// ASSUMPTION (WQ-011): the DUMMY indicator follows RecordsService.GetSourceModes, same path in
// mock and live. Hidden while loading or on error so it never claims more than it knows.
export function DummyIndicator() {
  const { t } = useTranslation();
  const { data } = useQuery(RecordsService.method.getSourceModes, {});
  const hasDummy = data?.modes.some((m) => m.mode === SourceMode.DUMMY) ?? false;
  if (!hasDummy) return null;

  return (
    <span
      title={t("shell.dummy.hint")}
      className="inline-flex h-6 items-center gap-1 rounded-sm border border-dummy-border bg-dummy px-2 text-xs font-medium text-dummy-foreground"
    >
      <FlaskConical aria-hidden="true" className="size-3.5" />
      {t("shell.dummy.label")}
    </span>
  );
}
