import { act, screen } from "@testing-library/react";
import i18n from "i18next";
import { describe, expect, it } from "vitest";
import en from "@/locales/en/common.json";
import id from "@/locales/id/common.json";
import { renderApp } from "@/test/render-app";
import { UserMenu } from "./user-menu";

async function renderMenu() {
  await renderApp({
    routes: [{ path: "*", element: <UserMenu /> }],
    path: "/cases/case-001/search",
    roles: ["analyst", "auditor"],
  });
  await screen.findByRole("button", { name: id.shell.userMenu });
}

describe("UserMenu roles", () => {
  it("shows translated role names in Indonesian, not the raw role ids", async () => {
    await renderMenu();

    const expected = [id.roles.analyst, id.roles.auditor].join(", ");
    expect(screen.getByText(expected)).toBeInTheDocument();
    expect(screen.queryByText("analyst, auditor")).not.toBeInTheDocument();
  });

  it("shows translated role names in English after switching language", async () => {
    await renderMenu();

    await act(async () => {
      await i18n.changeLanguage("en");
    });

    expect(screen.getByText([en.roles.analyst, en.roles.auditor].join(", "))).toBeInTheDocument();
  });
});
