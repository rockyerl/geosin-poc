import { useMutation } from "@connectrpc/connect-query";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { useCaseActions } from "@/app/use-case-actions";
import { ErrorNotice } from "@/components/error-notice";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CaseService } from "@/gen/geosint/cases/v1/cases_pb";
import { DESCRIPTION_MAX, PURPOSE_MAX, TITLE_MAX } from "@/lib/case-session";

interface NewCaseDialogProps {
  open: boolean;
  onClose: () => void;
}

export function NewCaseDialog({ open, onClose }: NewCaseDialogProps) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} className="w-full max-w-lg">
      <NewCaseForm titleId={titleId} onClose={onClose} />
    </Dialog>
  );
}

// Mounted only while open, so every opening starts empty.
function NewCaseForm({ titleId, onClose }: { titleId: string; onClose: () => void }) {
  const { t } = useTranslation();
  const { openCase } = useCaseActions();
  const mutation = useMutation(CaseService.method.createCase);
  const titleField = useId();
  const descriptionField = useId();
  const purposeField = useId();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [purpose, setPurpose] = useState("");

  const ready = title.trim() !== "" && purpose.trim() !== "";

  return (
    <form
      className="grid gap-4 p-gutter"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!ready || mutation.isPending) return;
        try {
          const res = await mutation.mutateAsync({
            title: title.trim(),
            description: description.trim(),
          });
          if (!res.caseInfo) return;
          onClose();
          openCase({ id: res.caseInfo.id, title: res.caseInfo.title }, purpose.trim());
        } catch {
          // The mutation error renders below via ErrorNotice.
        }
      }}
    >
      <h2 id={titleId} className="text-base font-semibold">
        {t("cases.new")}
      </h2>

      <div className="grid gap-1">
        <label htmlFor={titleField} className="text-xs font-medium text-muted-foreground">
          {t("cases.field.title")}
        </label>
        <Input
          id={titleField}
          required
          maxLength={TITLE_MAX}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div className="grid gap-1">
        <label htmlFor={descriptionField} className="text-xs font-medium text-muted-foreground">
          {t("cases.field.description")}
        </label>
        <Textarea
          id={descriptionField}
          maxLength={DESCRIPTION_MAX}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="grid gap-1">
        <label htmlFor={purposeField} className="text-xs font-medium text-muted-foreground">
          {t("cases.purpose.label")}
        </label>
        <Textarea
          id={purposeField}
          required
          maxLength={PURPOSE_MAX}
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
        />
        <p className="text-xs text-muted-foreground tabular-nums">
          {t("cases.purpose.count", { count: [...purpose].length, max: PURPOSE_MAX })}
        </p>
      </div>

      {mutation.error ? <ErrorNotice error={mutation.error} /> : null}

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={!ready || mutation.isPending}>
          {mutation.isPending ? t("common.working") : t("cases.create")}
        </Button>
      </div>
    </form>
  );
}
