import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initI18n } from "@/lib/i18n";
import { DEFAULT_PREFERENCES, initPreferences, usePreferences } from "@/lib/preferences";
import en from "@/locales/en/common.json";
import id from "@/locales/id/common.json";
import { PreferencesPanel } from "./preferences-panel";

const i18n = initI18n();
let stop: (() => void) | undefined;

function combobox(name: string): HTMLElement {
  return screen.getByRole("combobox", { name });
}

beforeEach(async () => {
  usePreferences.setState({ ...DEFAULT_PREFERENCES });
  await vi.waitFor(() => expect(i18n.language).toBe("id"));
});

afterEach(() => {
  stop?.();
  stop = undefined;
});

describe("PreferencesPanel", () => {
  it("renders the Indonesian labels by default", () => {
    render(<PreferencesPanel />);

    expect(screen.getByRole("heading", { name: id.preferences.title })).toBeInTheDocument();
    expect(combobox(id.preferences.theme.label)).toBeInTheDocument();
    expect(combobox(id.preferences.density.label)).toBeInTheDocument();
    expect(combobox(id.preferences.language.label)).toBeInTheDocument();
  });

  it("shows the English labels after choosing English", async () => {
    const user = userEvent.setup();
    render(<PreferencesPanel />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: id.preferences.language.label }),
      "en",
    );

    expect(await screen.findByRole("heading", { name: en.preferences.title })).toBeInTheDocument();
    expect(combobox(en.preferences.theme.label)).toBeInTheDocument();
    expect(combobox(en.preferences.density.label)).toBeInTheDocument();
    expect(combobox(en.preferences.language.label)).toBeInTheDocument();
  });

  it("updates the store and removes the dark class after choosing Light", async () => {
    stop = initPreferences();
    const user = userEvent.setup();
    render(<PreferencesPanel />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: id.preferences.theme.label }),
      "light",
    );

    expect(usePreferences.getState().theme).toBe("light");
    expect(document.documentElement).not.toHaveClass("dark");
  });

  it("updates the density in the store after choosing Comfortable", async () => {
    const user = userEvent.setup();
    render(<PreferencesPanel />);

    await user.selectOptions(
      screen.getByRole("combobox", { name: id.preferences.density.label }),
      "comfortable",
    );

    expect(usePreferences.getState().density).toBe("comfortable");
  });
});
