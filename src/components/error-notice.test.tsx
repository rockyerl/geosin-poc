import { Code, ConnectError } from "@connectrpc/connect";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { initI18n } from "@/lib/i18n";
import { REQUEST_ID_HEADER } from "@/lib/interceptors";
import en from "@/locales/en/common.json";
import id from "@/locales/id/common.json";
import { ErrorNotice } from "./error-notice";

const i18n = initI18n();

function denied(requestId?: string): ConnectError {
  return new ConnectError(
    "raw server text",
    Code.PermissionDenied,
    requestId ? new Headers({ [REQUEST_ID_HEADER]: requestId }) : undefined,
  );
}

beforeEach(async () => {
  await i18n.changeLanguage("id");
});

afterEach(async () => {
  await i18n.changeLanguage("id");
});

describe("ErrorNotice", () => {
  it("TC-007 shows the friendly permission-denied message with the gateway request ID", () => {
    render(<ErrorNotice error={denied("mock-req-000042")} />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(id.errors.permissionDenied);
    expect(alert).toHaveTextContent(`${id.errors.requestId} mock-req-000042`);
  });

  it("shows the same message and request ID in English", async () => {
    await i18n.changeLanguage("en");

    render(<ErrorNotice error={denied("mock-req-000042")} />);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(en.errors.permissionDenied);
    expect(alert).toHaveTextContent(`${en.errors.requestId} mock-req-000042`);
  });

  it("shows no request ID line when the error carries no metadata", () => {
    render(<ErrorNotice error={denied()} />);

    expect(screen.getByRole("alert")).toHaveTextContent(id.errors.permissionDenied);
    expect(screen.queryByText(id.errors.requestId, { exact: false })).not.toBeInTheDocument();
  });

  it("does not render the raw server message", () => {
    render(<ErrorNotice error={denied("mock-req-000042")} />);

    expect(screen.queryByText("raw server text", { exact: false })).not.toBeInTheDocument();
  });
});
