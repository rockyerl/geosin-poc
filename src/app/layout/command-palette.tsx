import { type KeyboardEvent as ReactKeyboardEvent, useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Dialog } from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth/auth-context";
import { useCaseSession } from "@/lib/case-session";
import {
  DENSITY_OPTIONS,
  LANGUAGE_OPTIONS,
  THEME_OPTIONS,
  usePreferences,
} from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { useCaseActions } from "../use-case-actions";
import { visibleNavItems } from "./nav-items";

type Group = "navigation" | "case" | "preferences" | "session";

interface PaletteCommand {
  id: string;
  group: Group;
  label: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onChangePurpose: () => void;
}

export function CommandPalette({ open, onClose, onChangePurpose }: CommandPaletteProps) {
  const titleId = useId();
  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} className="w-full max-w-xl">
      <PaletteBody titleId={titleId} onClose={onClose} onChangePurpose={onChangePurpose} />
    </Dialog>
  );
}

// Mounted only while open, so the query and the active row reset on every opening.
function PaletteBody({
  titleId,
  onClose,
  onChangePurpose,
}: {
  titleId: string;
  onClose: () => void;
  onChangePurpose: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const { switchCase, logout } = useCaseActions();
  const caseId = useCaseSession((s) => s.caseId);
  const setTheme = usePreferences((s) => s.setTheme);
  const setDensity = usePreferences((s) => s.setDensity);
  const setLanguage = usePreferences((s) => s.setLanguage);
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const commands = useMemo<PaletteCommand[]>(
    () => [
      ...visibleNavItems(session.roles).map((item) => ({
        id: `nav-${item.id}`,
        group: "navigation" as const,
        label: t(item.labelKey),
        run: () => void navigate(`/cases/${caseId}/${item.path}`),
      })),
      { id: "case-switch", group: "case", label: t("shell.switchCase"), run: switchCase },
      {
        id: "case-purpose",
        group: "case",
        label: t("shell.changePurpose"),
        run: onChangePurpose,
      },
      ...THEME_OPTIONS.map((value) => ({
        id: `theme-${value}`,
        group: "preferences" as const,
        label: t("palette.theme", { value: t(`preferences.theme.${value}`) }),
        run: () => setTheme(value),
      })),
      ...DENSITY_OPTIONS.map((value) => ({
        id: `density-${value}`,
        group: "preferences" as const,
        label: t("palette.density", { value: t(`preferences.density.${value}`) }),
        run: () => setDensity(value),
      })),
      ...LANGUAGE_OPTIONS.map((value) => ({
        id: `language-${value}`,
        group: "preferences" as const,
        label: t("palette.language", { value: t(`languageNames.${value}`) }),
        run: () => setLanguage(value),
      })),
      {
        id: "session-logout",
        group: "session",
        label: t("shell.logout"),
        run: () => void logout(),
      },
    ],
    [
      session.roles,
      t,
      navigate,
      caseId,
      switchCase,
      onChangePurpose,
      setTheme,
      setDensity,
      setLanguage,
      logout,
    ],
  );

  const needle = query.trim().toLowerCase();
  const visible = commands.filter((c) => c.label.toLowerCase().includes(needle));
  const activeIndex = visible.length === 0 ? -1 : Math.min(active, visible.length - 1);

  // Commands are already ordered by group; keep each one's index in the flat list for navigation.
  const groups = visible.reduce<
    { group: Group; items: { command: PaletteCommand; index: number }[] }[]
  >((acc, command, index) => {
    const last = acc[acc.length - 1];
    if (last && last.group === command.group) last.items.push({ command, index });
    else acc.push({ group: command.group, items: [{ command, index }] });
    return acc;
  }, []);

  const run = (command: PaletteCommand) => {
    onClose();
    command.run();
  };

  const onKeyDown = (e: ReactKeyboardEvent) => {
    if (visible.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((activeIndex + 1) % visible.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((activeIndex - 1 + visible.length) % visible.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const command = visible[activeIndex];
      if (command) run(command);
    }
  };

  return (
    <div>
      <h2 id={titleId} className="sr-only">
        {t("palette.open")}
      </h2>
      <input
        data-autofocus
        role="combobox"
        aria-expanded="true"
        aria-controls={listId}
        aria-activedescendant={activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        aria-label={t("palette.placeholder")}
        placeholder={t("palette.placeholder")}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        className="h-12 w-full rounded-t-xl border-b border-border bg-transparent px-4 text-sm focus-visible:border-ring"
      />
      <div
        id={listId}
        role="listbox"
        aria-label={t("palette.open")}
        className="max-h-96 overflow-auto p-1"
      >
        {visible.length === 0 ? (
          <p className="px-3 py-2 text-sm text-muted-foreground">{t("palette.empty")}</p>
        ) : null}
        {groups.map((g) => {
          const headingId = `${listId}-group-${g.group}`;
          return (
            // biome-ignore lint/a11y/useSemanticElements: ARIA listbox groups use role="group"; <fieldset> is for form controls
            <div key={g.group} role="group" aria-labelledby={headingId}>
              <p
                id={headingId}
                className="px-3 pt-2 pb-1 text-xs font-medium text-muted-foreground"
              >
                {t(`palette.group.${g.group}`)}
              </p>
              {g.items.map(({ command, index }) => (
                // Keys are handled on the combobox input (aria-activedescendant); rows are mouse targets.
                // biome-ignore lint/a11y/useKeyWithClickEvents: keys are handled on the combobox input
                <div
                  key={command.id}
                  id={`${listId}-${index}`}
                  role="option"
                  tabIndex={-1}
                  aria-selected={index === activeIndex}
                  onClick={() => run(command)}
                  onMouseMove={() => setActive(index)}
                  className={cn(
                    "flex h-row cursor-pointer items-center gap-2 rounded-sm px-3 text-sm",
                    index === activeIndex && "bg-accent text-accent-foreground",
                  )}
                >
                  <span className="truncate">{command.label}</span>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
