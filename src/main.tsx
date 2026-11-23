import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "@/app/app";
import { Providers } from "@/app/providers";
import { createQueryClient } from "@/app/query-client";
import { API_MODE } from "@/lib/api-mode";
import { createOidcAuthClient } from "@/lib/auth/oidc-client";
import type { AuthClient, AuthSession } from "@/lib/auth/types";
import { getActiveContext } from "@/lib/case-session";
import { initI18n } from "@/lib/i18n";
import { initPreferences } from "@/lib/preferences";
import { createAppTransport } from "@/lib/transport";
import "./index.css";

initPreferences();
initI18n();

const root = document.getElementById("root");
if (!root) throw new Error("Root element #root missing");

let auth: AuthClient;
let getMockSession: () => AuthSession | null = () => null;
if (API_MODE === "mock") {
  // Dynamic import keeps the mock auth client out of the live build.
  const { createMockAuthClient } = await import("@/mocks/mock-auth");
  const mock = createMockAuthClient();
  auth = mock;
  getMockSession = mock.getSession;
} else {
  auth = createOidcAuthClient();
}

const transport = await createAppTransport({
  getAccessToken: () => auth.getAccessToken(),
  getContext: getActiveContext,
  onUnauthenticated: () => void auth.login(),
  getMockSession,
});
const queryClient = createQueryClient();

createRoot(root).render(
  <StrictMode>
    <Providers auth={auth} transport={transport} queryClient={queryClient}>
      <App />
    </Providers>
  </StrictMode>,
);
