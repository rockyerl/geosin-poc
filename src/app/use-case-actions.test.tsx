import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { useCaseSession } from "@/lib/case-session";
import { renderApp } from "@/test/render-app";
import { useCaseActions } from "./use-case-actions";

function Actions() {
  const actions = useCaseActions();
  return (
    <>
      <button
        type="button"
        onClick={() => actions.openCase({ id: "case-002", title: "Kasus Dua" }, "tujuan baru")}
      >
        open
      </button>
      <button type="button" onClick={() => actions.switchCase()}>
        switch
      </button>
      <button type="button" onClick={() => void actions.logout()}>
        logout
      </button>
    </>
  );
}

const ROUTES = [{ path: "*", element: <Actions /> }];
const OPEN_CASE = {
  id: "case-001",
  title: "Operasi Gabungan Pesisir & Perbatasan Sebatik (dummy)",
};
const CACHE_KEY = ["entity", "search-probe"];

async function setup() {
  const user = userEvent.setup();
  const view = await renderApp({
    routes: ROUTES,
    path: "/cases/case-001/map",
    activeCase: OPEN_CASE,
  });
  view.queryClient.setQueryData(CACHE_KEY, 12);
  await screen.findByRole("button", { name: "open" });
  return { user, ...view };
}

// The query keys carry no ctx, so the cache is the only thing keeping one case's data out of the next.
describe("useCaseActions", () => {
  it("openCase empties the query cache, stores the new case and purpose, and navigates to its map view", async () => {
    const { user, queryClient } = await setup();

    await user.click(screen.getByRole("button", { name: "open" }));

    expect(queryClient.getQueryData(CACHE_KEY)).toBeUndefined();
    expect(useCaseSession.getState()).toMatchObject({
      caseId: "case-002",
      caseTitle: "Kasus Dua",
      purpose: "tujuan baru",
    });
    await waitFor(() =>
      expect(screen.getByTestId("location")).toHaveTextContent("/cases/case-002/map"),
    );
  });

  it("switchCase empties the query cache, closes the case and navigates to the picker", async () => {
    const { user, queryClient } = await setup();

    await user.click(screen.getByRole("button", { name: "switch" }));

    expect(queryClient.getQueryData(CACHE_KEY)).toBeUndefined();
    expect(useCaseSession.getState()).toMatchObject({ caseId: null, purpose: null });
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent(/^\/cases$/));
  });

  it("logout empties the query cache, closes the case and signs out", async () => {
    const { user, queryClient, auth } = await setup();

    await user.click(screen.getByRole("button", { name: "logout" }));

    expect(queryClient.getQueryData(CACHE_KEY)).toBeUndefined();
    expect(useCaseSession.getState()).toMatchObject({ caseId: null, purpose: null });
    expect(auth.logout).toHaveBeenCalledTimes(1);
  });
});
