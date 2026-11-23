import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { usePreferences } from "@/lib/preferences";
import id from "@/locales/id/common.json";
import { renderApp, shellRoutes } from "@/test/render-app";

const CASE = { id: "case-001", title: "Operasi Pesisir Utara (dummy)" };
const OPEN_KEYS = "{Control>}k{/Control}";

async function renderShell(roles: Parameters<typeof renderApp>[0]["roles"] = ["analyst"]) {
  const view = await renderApp({
    routes: shellRoutes(),
    path: "/cases/case-001/search",
    activeCase: CASE,
    roles,
  });
  await screen.findByTestId("route-search");
  return { user: userEvent.setup(), ...view };
}

const paletteInput = () => screen.getByRole("combobox", { name: id.palette.placeholder });
// Scoped to the palette: Audit, Switch case and Log out also appear in the sidebar and user menu.
const paletteOptions = () =>
  within(screen.getByRole("listbox", { name: id.palette.open })).queryAllByRole("option");
const labels = () => paletteOptions().map((o) => o.textContent);

describe("CommandPalette", () => {
  it("opens with Ctrl+K and closes with Escape", async () => {
    const { user } = await renderShell();
    expect(
      screen.queryByRole("combobox", { name: id.palette.placeholder }),
    ).not.toBeInTheDocument();

    await user.keyboard(OPEN_KEYS);
    expect(await screen.findByRole("combobox", { name: id.palette.placeholder })).toHaveFocus();

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(
        screen.queryByRole("combobox", { name: id.palette.placeholder }),
      ).not.toBeInTheDocument(),
    );
  });

  it("filters the commands by the typed text, ignoring case", async () => {
    const { user } = await renderShell();
    await user.keyboard(OPEN_KEYS);
    await screen.findByRole("combobox", { name: id.palette.placeholder });

    await user.type(paletteInput(), "PETA");

    expect(labels()).toEqual([id.nav.map]);
  });

  it("shows the empty message when no command matches", async () => {
    const { user } = await renderShell();
    await user.keyboard(OPEN_KEYS);
    await screen.findByRole("combobox", { name: id.palette.placeholder });

    await user.type(paletteInput(), "zzzz");

    expect(paletteOptions()).toHaveLength(0);
    expect(screen.getByText(id.palette.empty)).toBeInTheDocument();
  });

  it("navigates to the highlighted view on ArrowDown then Enter and closes", async () => {
    const { user } = await renderShell();
    await user.keyboard(OPEN_KEYS);
    await screen.findByRole("combobox", { name: id.palette.placeholder });

    // Order: Search (active), Link chart.
    await user.keyboard("{ArrowDown}{Enter}");

    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent("/cases/case-001/graph"),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("combobox", { name: id.palette.placeholder }),
      ).not.toBeInTheDocument(),
    );
  });

  it("groups the commands under role=group elements named by their headings", async () => {
    const { user } = await renderShell();
    await user.keyboard(OPEN_KEYS);
    await screen.findByRole("combobox", { name: id.palette.placeholder });
    const list = screen.getByRole("listbox", { name: id.palette.open });

    for (const name of [
      id.palette.group.navigation,
      id.palette.group.case,
      id.palette.group.preferences,
      id.palette.group.session,
    ]) {
      expect(within(list).getByRole("group", { name })).toBeInTheDocument();
    }
    expect(
      within(within(list).getByRole("group", { name: id.palette.group.navigation })).getByRole(
        "option",
        { name: id.nav.map },
      ),
    ).toBeInTheDocument();
  });

  it("does not offer the Audit command to an analyst", async () => {
    const { user } = await renderShell(["analyst"]);
    await user.keyboard(OPEN_KEYS);
    await screen.findByRole("combobox", { name: id.palette.placeholder });

    expect(labels()).not.toContain(id.nav.audit);
  });

  it("offers the Audit command to an auditor", async () => {
    const { user } = await renderShell(["auditor"]);
    await user.keyboard(OPEN_KEYS);
    await screen.findByRole("combobox", { name: id.palette.placeholder });

    expect(labels()).toContain(id.nav.audit);
  });

  it("sets the theme preference from the theme command", async () => {
    const { user } = await renderShell();
    await user.keyboard(OPEN_KEYS);
    await screen.findByRole("combobox", { name: id.palette.placeholder });
    const light = id.palette.theme.replace("{{value}}", id.preferences.theme.light);

    await user.type(paletteInput(), light);
    await user.keyboard("{Enter}");

    expect(usePreferences.getState().theme).toBe("light");
  });
});
