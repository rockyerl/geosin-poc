import { Code, ConnectError, createRouterTransport } from "@connectrpc/connect";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CaseService } from "@/gen/geosint/cases/v1/cases_pb";
import { useCaseSession } from "@/lib/case-session";
import { REQUEST_ID_HEADER } from "@/lib/interceptors";
import id from "@/locales/id/common.json";
import { renderApp } from "@/test/render-app";
import { CasePickerPage } from "./case-picker-page";

const CASE_ONE = "Operasi Gabungan Pesisir & Perbatasan Sebatik (dummy)";
const CASE_TWO = "Pemantauan Alur Maritim Selat Makassar (dummy)";
const CLOSED_CASE = "Arsip Latihan Gabungan 2025 (dummy)";

const ROUTES = [
  { path: "/cases", element: <CasePickerPage /> },
  { path: "/cases/:caseId/map", element: <p data-testid="route-map">map</p> },
];

async function renderPicker(roles: Parameters<typeof renderApp>[0]["roles"] = ["analyst"]) {
  const view = await renderApp({ routes: ROUTES, path: "/cases", activeCase: null, roles });
  await screen.findByRole("listbox", { name: id.cases.list });
  return { user: userEvent.setup(), ...view };
}

const openButton = () => screen.getByRole("button", { name: id.cases.open });
const purposeField = () => screen.getByRole("textbox", { name: id.cases.purpose.label });

// TC-002 (no case: data routes blocked, picker shown) is the e2e test in e2e/shell.spec.ts.
describe("CasePickerPage", () => {
  it("lists the cases the analyst is a member of and hides the closed one", async () => {
    await renderPicker();

    const options = within(screen.getByRole("listbox")).getAllByRole("option");

    expect(options.map((o) => o.textContent)).toEqual([CASE_ONE, CASE_TWO]);
  });

  it("shows a closed case with a Closed badge to a supervisor who asks for closed cases", async () => {
    const { user } = await renderPicker(["supervisor"]);

    await user.click(screen.getByRole("checkbox", { name: id.cases.showClosed }));

    const closed = (await screen.findByText(CLOSED_CASE)).closest('[role="option"]');
    expect(closed).toHaveTextContent(id.cases.closed);
  });

  it("TC-010 pre-selects the first open case and default purpose for 1-click entry to Map, and disables Open when purpose is cleared", async () => {
    const { user } = await renderPicker();

    expect(screen.getByRole("option", { name: CASE_ONE })).toHaveAttribute("aria-selected", "true");
    expect(purposeField()).toHaveValue(id.cases.purpose.default);
    expect(openButton()).toBeEnabled();

    await user.clear(purposeField());
    expect(openButton()).toBeDisabled();

    await user.type(purposeField(), "   ");
    expect(openButton()).toBeDisabled();

    await user.clear(purposeField());
    await user.type(purposeField(), id.cases.purpose.default);
    await user.click(openButton());

    expect(useCaseSession.getState()).toMatchObject({
      caseId: "case-001",
      caseTitle: CASE_ONE,
      purpose: id.cases.purpose.default,
    });
    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent("/cases/case-001/map"),
    );
  });

  it("opens in 1 click without typing when using the pre-filled default case and purpose", async () => {
    const { user } = await renderPicker();

    await user.click(openButton());

    expect(useCaseSession.getState()).toMatchObject({
      caseId: "case-001",
      caseTitle: CASE_ONE,
      purpose: id.cases.purpose.default,
    });
    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent("/cases/case-001/map"),
    );
  });

  it("selects the next case with the arrow keys", async () => {
    const { user } = await renderPicker();

    screen.getByRole("listbox").focus();
    await user.keyboard("{ArrowDown}");

    expect(screen.getByRole("option", { name: CASE_TWO })).toHaveAttribute("aria-selected", "true");
  });

  it("creates a case from the dialog and opens it on the map view with the purpose", async () => {
    const { user } = await renderPicker();

    await user.click(screen.getByRole("button", { name: id.cases.new }));
    const dialog = await screen.findByRole("dialog");
    await user.type(
      within(dialog).getByRole("textbox", { name: id.cases.field.title }),
      "Kasus uji",
    );
    await user.type(
      within(dialog).getByRole("textbox", { name: id.cases.purpose.label }),
      "Pelatihan analis",
    );
    await user.click(within(dialog).getByRole("button", { name: id.cases.create }));

    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent("/cases/case-100/map"),
    );
    expect(useCaseSession.getState()).toMatchObject({
      caseId: "case-100",
      caseTitle: "Kasus uji",
      purpose: "Pelatihan analis",
    });
  });

  it("keeps Create disabled until the title and purpose are filled", async () => {
    const { user } = await renderPicker();

    await user.click(screen.getByRole("button", { name: id.cases.new }));
    const dialog = await screen.findByRole("dialog");

    expect(within(dialog).getByRole("button", { name: id.cases.create })).toBeDisabled();
  });

  it("shows the empty message when the filter matches no case", async () => {
    const { user } = await renderPicker();

    await user.type(screen.getByRole("textbox", { name: id.cases.filter }), "tidak ada yang cocok");

    expect(await screen.findByText(id.cases.empty)).toBeInTheDocument();
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("shows the friendly error with the request ID when listing cases fails", async () => {
    const failing = createRouterTransport(({ service }) => {
      service(CaseService, {
        listCases() {
          throw new ConnectError(
            "internal detail",
            Code.PermissionDenied,
            new Headers({ [REQUEST_ID_HEADER]: "mock-req-000777" }),
          );
        },
      });
    });

    await renderApp({ routes: ROUTES, path: "/cases", activeCase: null, transport: failing });

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(id.errors.permissionDenied);
    expect(alert).toHaveTextContent("mock-req-000777");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });
});
