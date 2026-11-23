import { ROLES, type Role } from "@/lib/auth/roles";
import type { AuthClient, AuthSession } from "@/lib/auth/types";

function resolveRoles(): Role[] {
  const fromUrl = new URLSearchParams(window.location.search).get("mockRoles");
  const raw = fromUrl ?? import.meta.env.VITE_MOCK_ROLES ?? "analyst";
  const wanted = raw.split(",").map((r) => r.trim());
  return ROLES.filter((role) => wanted.includes(role));
}

export interface MockAuthClient extends AuthClient {
  getSession(): AuthSession | null;
}

// Mock-mode stand-in for Keycloak. Roles come from ?mockRoles=, else VITE_MOCK_ROLES, else analyst.
export function createMockAuthClient(): MockAuthClient {
  let session: AuthSession | null = {
    userId: "mock-user",
    displayName: "analis.dummy",
    roles: resolveRoles(),
    accessToken: "mock-token",
  };
  const listeners = new Set<(s: AuthSession | null) => void>();

  // Memoised like the OIDC client, so StrictMode's second effect run sees the same result.
  let initPromise: Promise<AuthSession | null> | null = null;

  return {
    init() {
      initPromise ??= Promise.resolve(session);
      return initPromise;
    },
    async login() {},
    async logout() {
      session = null;
      for (const listener of listeners) listener(null);
      window.location.assign("/");
    },
    getAccessToken: () => session?.accessToken ?? null,
    getSession: () => session,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
