import type { Transport } from "@connectrpc/connect";
import { createConnectTransport } from "@connectrpc/connect-web";
import { API_MODE } from "./api-mode";
import type { AuthSession } from "./auth/types";
import {
  type ActiveContext,
  createAuthInterceptor,
  createContextInterceptor,
  createErrorInterceptor,
} from "./interceptors";

export interface TransportDeps {
  getAccessToken: () => string | null;
  getContext: () => ActiveContext | null;
  onUnauthenticated: () => void;
  getMockSession: () => AuthSession | null; // used only in mock mode
}

export async function createAppTransport(deps: TransportDeps): Promise<Transport> {
  // Outermost first: errors wrap everything, auth runs before the context check.
  const interceptors = [
    createErrorInterceptor(deps.onUnauthenticated),
    createAuthInterceptor(deps.getAccessToken),
    createContextInterceptor(deps.getContext),
  ];

  if (API_MODE === "mock") {
    // Dynamic import inside the branch so the live build drops the fixtures.
    const { createMockTransport } = await import("@/mocks/router-transport");
    return createMockTransport(interceptors, deps.getMockSession);
  }

  // WQ-006 default: gateway on the app origin unless VITE_GATEWAY_URL says otherwise.
  return createConnectTransport({
    baseUrl: import.meta.env.VITE_GATEWAY_URL || window.location.origin,
    interceptors,
  });
}
