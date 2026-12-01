import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { usePreferences } from "@/lib/preferences";
import id from "@/locales/id/common.json";
import { renderApp, shellRoutes } from "@/test/render-app";

const CASE = { id: "case-001", title: "Operasi Gabungan Pesisir & Perbatasan Sebatik (dummy)" };
const OPEN_KEYS = "{Control>}k{/Control}";

async function renderShell(roles: Parameters<typeof renderApp>[0]["roles"] = ["analyst"]) {
  const view = await renderApp({
    routes: shellRoutes(),
    path: "/cases/case-001/map",
    activeCase: CASE,
    roles,
  });
  await screen.findByTestId("route-map");
  return { user: userEvent.setup(), ...view };
}

const paletteInput = () => screen.getByRole("combobox", { name: id.palette.placeholder });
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

    // Order: Map (active), Search.
    await user.keyboard("{ArrowDown}{Enter}");

    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent("/cases/case-001/search"),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("combobox", { name: id.palette.placeholder }),
      ).not.toBeInTheDocument(),
    );
  });

  it("groups the commands under role=group elements and exposes only the four GEOSINT views", async () => {
    const { user } = await renderShell(["analyst", "auditor", "admin"]);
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
    const navGroup = within(list).getByRole("group", { name: id.palette.group.navigation });
    expect(
      within(navGroup)
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual([id.nav.map, id.nav.search, id.nav.graph, id.nav.timeline]);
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
