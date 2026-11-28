import { timestampDate } from "@bufbuild/protobuf/wkt";
import { createClient } from "@connectrpc/connect";
import { useTransport } from "@connectrpc/connect-query";
import { Check, Copy, Eye, ShieldAlert } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { DummyBadge } from "@/components/dummy-badge";
import { ErrorNotice } from "@/components/error-notice";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { CaseService } from "@/gen/geosint/cases/v1/cases_pb";
import type { SourceRef } from "@/gen/geosint/common/v1/common_pb";

// Subtle audit transparency indicator on logged actions (geosint-ui SKILL.md).
export function LoggedMark() {
  const { t } = useTranslation();
  return (
    <span
      title={t("entity.logged.hint")}
      className="inline-flex items-center gap-1 text-xs text-subtle-foreground"
    >
      <ShieldAlert aria-hidden="true" className="size-3 shrink-0" />
      {t("entity.logged.label")}
    </span>
  );
}

function formatUtc(source: SourceRef): string {
  if (!source.collectedAt) return "—";
  const d = timestampDate(source.collectedAt);
  return `${d.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

export function SourceList({ sources }: { sources: readonly SourceRef[] }) {
  const { t } = useTranslation();
  const transport = useTransport();
  const dialogTitleId = useId();
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [rawPreview, setRawPreview] = useState<{
    sourceId: string;
    connector: string;
    sha256: string;
    url: string;
  } | null>(null);
  const [rawError, setRawError] = useState<unknown>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const copyHash = async (sourceId: string, sha256: string) => {
    try {
      await navigator.clipboard?.writeText(sha256);
      setCopiedId(sourceId);
    } catch {
      // Clipboard may be unavailable in restricted contexts; ignore silently.
    }
  };

  const viewRaw = async (source: SourceRef) => {
    if (!source.rawObject) return;
    setRawError(null);
    setLoadingId(source.sourceId);
    try {
      const client = createClient(CaseService, transport);
      const res = await client.getDownloadUrl({ object: source.rawObject });
      setRawPreview({
        sourceId: source.sourceId,
        connector: source.connector,
        sha256: source.rawObject.sha256,
        url: res.url,
      });
    } catch (err) {
      setRawError(err);
    } finally {
      setLoadingId(null);
    }
  };

  if (sources.length === 0) {
    return <p className="text-xs text-muted-foreground">{t("entity.sources.empty")}</p>;
  }

  return (
    <div className="grid gap-2">
      {rawError ? <ErrorNotice error={rawError} /> : null}
      {sources.map((src) => {
        const sha = src.rawObject?.sha256 ?? "";
        const shortSha = sha ? `${sha.slice(0, 12)}…` : "—";
        const isCopied = copiedId === src.sourceId;

        return (
          <div
            key={`${src.connector}-${src.sourceId}`}
            className="grid gap-1.5 rounded-md border border-border bg-surface-inset p-2.5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-xs bg-card px-1.5 py-0.5 font-medium text-foreground">
                  {src.connector}
                </span>
                <span className="text-muted-foreground tabular-nums">{formatUtc(src)}</span>
              </div>
              {src.isDummy ? <DummyBadge /> : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <span>SHA-256:</span>
                <code title={sha} className="font-mono text-foreground">
                  {shortSha}
                </code>
                {sha ? (
                  <button
                    type="button"
                    onClick={() => void copyHash(src.sourceId, sha)}
                    aria-label={t("entity.sources.copyHash")}
                    title={t("entity.sources.copyHash")}
                    className="inline-flex size-5 items-center justify-center rounded-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {isCopied ? (
                      <Check aria-hidden="true" className="size-3 text-success" />
                    ) : (
                      <Copy aria-hidden="true" className="size-3" />
                    )}
                  </button>
                ) : null}
              </div>

              {src.rawObject ? (
                <div className="flex items-center gap-2">
                  <LoggedMark />
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={loadingId === src.sourceId}
                    onClick={() => void viewRaw(src)}
                  >
                    <Eye aria-hidden="true" className="size-3.5" />
                    {t("entity.sources.viewRaw")}
                  </Button>
                </div>
              ) : null}
            </div>
          </div>
        );
      })}

      <Dialog
        open={rawPreview !== null}
        onClose={() => setRawPreview(null)}
        labelledBy={dialogTitleId}
        className="w-full max-w-lg"
      >
        {rawPreview ? (
          <div className="grid gap-3 p-gutter">
            <div className="flex items-center justify-between gap-2">
              <h3 id={dialogTitleId} className="text-base font-semibold">
                {t("entity.sources.rawTitle")}
              </h3>
              <LoggedMark />
            </div>
            <div className="grid gap-1 rounded-sm border border-border bg-surface-inset p-3 text-xs">
              <p>
                <span className="text-muted-foreground">{t("entity.sources.connectorLabel")}:</span>{" "}
                <span className="font-medium">{rawPreview.connector}</span>
              </p>
              <p>
                <span className="text-muted-foreground">ID:</span>{" "}
                <code className="font-mono">{rawPreview.sourceId}</code>
              </p>
              <p className="break-all">
                <span className="text-muted-foreground">SHA-256:</span>{" "}
                <code className="font-mono">{rawPreview.sha256}</code>
              </p>
              <p className="pt-1 break-all text-muted-foreground">{rawPreview.url}</p>
            </div>
            <div className="flex justify-end">
              <Button data-autofocus variant="secondary" onClick={() => setRawPreview(null)}>
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
