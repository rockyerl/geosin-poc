import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initI18n } from "@/lib/i18n";
import id from "@/locales/id/common.json";
import { AuthProvider } from "./auth-context";
import { type AuthClient, AuthConfigError } from "./types";

const i18n = initI18n();
const consoleMethods = ["log", "info", "warn", "error", "debug"] as const;

function clientRejecting(error: unknown): AuthClient {
  return {
    init: () => Promise.reject(error),
    login: async () => {},
    logout: async () => {},
    getAccessToken: () => null,
    subscribe: () => () => {},
  };
}

beforeEach(async () => {
  await i18n.changeLanguage("id");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("AuthProvider", () => {
  it("shows the sign-in failed message for a generic init() rejection, without logging", async () => {
    const spies = consoleMethods.map((name) =>
      vi.spyOn(console, name).mockImplementation(() => {}),
    );

    render(
      <AuthProvider client={clientRejecting(new Error("token=secret-value"))}>
        <p>app</p>
      </AuthProvider>,
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(id.auth.signInFailed);
    expect(alert).not.toHaveTextContent("secret-value");
    expect(screen.queryByText("app")).not.toBeInTheDocument();
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });

  it("shows the configuration message for an AuthConfigError", async () => {
    render(
      <AuthProvider client={clientRejecting(new AuthConfigError("bad authority"))}>
        <p>app</p>
      </AuthProvider>,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(id.auth.configError);
  });

  it("shows the redirecting status while init() is pending", () => {
    const pending: AuthClient = { ...clientRejecting(null), init: () => new Promise(() => {}) };

    render(
      <AuthProvider client={pending}>
        <p>app</p>
      </AuthProvider>,
    );

    expect(screen.getByRole("status")).toHaveTextContent(id.auth.redirecting);
  });
});
