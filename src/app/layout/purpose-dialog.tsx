import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { PURPOSE_MAX, useCaseSession } from "@/lib/case-session";

interface PurposeDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PurposeDialog({ open, onClose }: PurposeDialogProps) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} className="w-full max-w-lg">
      <PurposeForm titleId={titleId} onClose={onClose} />
    </Dialog>
  );
}

// Mounted only while the dialog is open, so the draft starts from the current purpose each time.
function PurposeForm({ titleId, onClose }: { titleId: string; onClose: () => void }) {
  const { t } = useTranslation();
  const fieldId = useId();
  const setPurpose = useCaseSession((s) => s.setPurpose);
  const [draft, setDraft] = useState(useCaseSession.getState().purpose ?? "");
  const trimmed = draft.trim();

  return (
    <form
      className="grid gap-4 p-gutter"
      onSubmit={(e) => {
        e.preventDefault();
        if (!trimmed) return;
        setPurpose(trimmed);
        onClose();
      }}
    >
      <h2 id={titleId} className="text-base font-semibold">
        {t("shell.changePurpose")}
      </h2>
      <div className="grid gap-1">
        <label htmlFor={fieldId} className="text-xs font-medium text-muted-foreground">
          {t("cases.purpose.label")}
        </label>
        <Textarea
          id={fieldId}
          required
          maxLength={PURPOSE_MAX}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <p className="text-xs text-muted-foreground tabular-nums">
          {t("cases.purpose.count", { count: [...draft].length, max: PURPOSE_MAX })}
        </p>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={!trimmed}>
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
}
