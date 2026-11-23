import type { Transport } from "@connectrpc/connect";
import { TransportProvider } from "@connectrpc/connect-query";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import {
  createMemoryRouter,
  Navigate,
  Outlet,
  type RouteObject,
  RouterProvider,
  useLocation,
} from "react-router";
import { vi } from "vitest";
import { CaseGuard } from "@/app/guards/case-guard";
import { RoleGuard } from "@/app/guards/role-guard";
import { AppLayout } from "@/app/layout/app-layout";
import { AuthProvider } from "@/lib/auth/auth-context";
import type { Role } from "@/lib/auth/roles";
import type { AuthClient, AuthSession } from "@/lib/auth/types";
import { getActiveContext, useCaseSession } from "@/lib/case-session";
import { initI18n } from "@/lib/i18n";
import { DEFAULT_PREFERENCES, usePreferences } from "@/lib/preferences";
import { createTestApi, DEFAULT_PURPOSE } from "./mock-api";

const i18n = initI18n();

function Root() {
  const location = useLocation();
  return (
    <>
      <Outlet />
      <output data-testid="location">{location.pathname}</output>
    </>
  );
}

function probe(name: string) {
  return <p data-testid={`route-${name}`}>{name}</p>;
}

// The real route tree without createBrowserRouter (router.tsx builds it at import time) and with
// stand-in views, so shell tests do not depend on the view RPCs.
export function shellRoutes(): RouteObject[] {
  return [
    { path: "/", element: <Navigate to="/cases" replace /> },
    // Mirrors router.tsx: the router exists before auth.init() rewrites the callback URL.
    { path: "/auth/callback", element: <Navigate to="/cases" replace /> },
    { path: "/cases", element: probe("picker") },
    {
      path: "/cases/:caseId",
      element: <CaseGuard />,
      children: [
        {
          element: <AppLayout />,
          children: [
            { path: "search", element: probe("search") },
            { path: "graph", element: probe("graph") },
            { path: "map", element: probe("map") },
            { path: "timeline", element: probe("timeline") },
            { path: "notes", element: probe("notes") },
            {
              path: "audit",
              element: <RoleGuard requiredRole="auditor">{probe("audit")}</RoleGuard>,
            },
          ],
        },
      ],
    },
  ];
}

export interface RenderAppOptions {
  routes: RouteObject[];
  path: string;
  roles?: readonly Role[];
  /** Open this case (with a purpose) before rendering; omit for the no-case state. */
  activeCase?: { id: string; title: string; purpose?: string } | null;
  /** Replaces the mock transport, e.g. to make an RPC fail. */
  transport?: Transport;
}

// Renders routes inside the same providers as the app: a fake signed-in AuthClient, the mock
// transport with the real interceptors, and a query client that never retries.
export async function renderApp(options: RenderAppOptions) {
  usePreferences.setState({ ...DEFAULT_PREFERENCES });
  await i18n.changeLanguage("id");
  useCaseSession.getState().clear();
  if (options.activeCase) {
    const { id, title, purpose } = options.activeCase;
    useCaseSession.getState().open({ id, title }, purpose ?? DEFAULT_PURPOSE);
  }

  const api = createTestApi({
    roles: options.roles,
    // The interceptor reads the live store, as in the app.
    getContext: getActiveContext,
  });
  const transport = options.transport ?? api.transport;
  const session: AuthSession = api.session;
  const auth: AuthClient = {
    init: async () => session,
    login: async () => {},
    logout: vi.fn(async () => {}),
    getAccessToken: () => session.accessToken,
    subscribe: () => () => {},
  };
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter([{ element: <Root />, children: options.routes }], {
    initialEntries: [options.path],
  });

  const result = render(
    <AuthProvider client={auth}>
      <TransportProvider transport={transport}>
        <QueryClientProvider client={queryClient}>
          <RouterProvider router={router} />
        </QueryClientProvider>
      </TransportProvider>
    </AuthProvider>,
  );

  return { ...result, auth, queryClient, router, session };
}
