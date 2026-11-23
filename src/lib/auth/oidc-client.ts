import {
  InMemoryWebStorage,
  Log,
  type User,
  UserManager,
  WebStorageStateStore,
} from "oidc-client-ts";
import { parseRoles } from "./roles";
import { type AuthClient, AuthConfigError, type AuthSession } from "./types";

// Re-exported so existing imports from this module keep working.
export { AuthConfigError } from "./types";

function toSession(user: User): AuthSession {
  const sub = user.profile.sub;
  const preferred = user.profile.preferred_username;
  return {
    userId: sub,
    displayName: typeof preferred === "string" ? preferred : sub,
    roles: parseRoles(user.access_token),
    accessToken: user.access_token,
  };
}

export function createOidcAuthClient(): AuthClient {
  // oidc-client-ts logs tokens and claims at debug level; keep it silent (CLAUDE.md rule 6).
  Log.setLevel(Log.NONE);

  let session: AuthSession | null = null;
  const listeners = new Set<(s: AuthSession | null) => void>();
  const publish = (next: AuthSession | null) => {
    session = next;
    for (const listener of listeners) listener(next);
  };

  // Built on first use so a config error surfaces from init() and the provider can show it.
  let manager: UserManager | null = null;
  const getManager = (): UserManager => {
    if (manager) return manager;

    const authority = import.meta.env.VITE_OIDC_AUTHORITY;
    const clientId = import.meta.env.VITE_OIDC_CLIENT_ID;
    if (!authority || !clientId) {
      throw new AuthConfigError("VITE_OIDC_AUTHORITY or VITE_OIDC_CLIENT_ID is empty");
    }
    // ASSUMPTION (WQ-007): Keycloak is served on the app origin, so CSP 'self' covers it.
    let sameOrigin = false;
    try {
      sameOrigin = new URL(authority).origin === window.location.origin;
    } catch {
      sameOrigin = false;
    }
    if (!sameOrigin) {
      throw new AuthConfigError("VITE_OIDC_AUTHORITY must share the app origin (WQ-007)");
    }

    const um = new UserManager({
      authority,
      client_id: clientId,
      redirect_uri: `${window.location.origin}/auth/callback`,
      post_logout_redirect_uri: `${window.location.origin}/`,
      response_type: "code",
      scope: "openid profile",
      // Renew with the refresh token: no iframe, so no frame-src in the CSP.
      automaticSilentRenew: true,
      monitorSession: false,
      // Tokens never persist; only the transient PKCE state survives the redirect.
      userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
      stateStore: new WebStorageStateStore({ store: window.sessionStorage }),
    });
    um.events.addUserLoaded((user) => publish(toSession(user)));
    um.events.addUserUnloaded(() => publish(null));
    manager = um;
    return um;
  };

  const doInit = async (): Promise<AuthSession | null> => {
    const um = getManager();
    let user: User | null | undefined;
    if (window.location.pathname === "/auth/callback") {
      user = await um.signinRedirectCallback();
      window.history.replaceState(null, "", "/cases");
    } else {
      user = await um.getUser();
    }
    if (!user || user.expired) {
      await um.signinRedirect();
      return null;
    }
    session = toSession(user);
    return session;
  };

  // Memoised: StrictMode runs effects twice, and a second signinRedirectCallback would fail.
  let initPromise: Promise<AuthSession | null> | null = null;

  return {
    init() {
      initPromise ??= doInit();
      return initPromise;
    },
    async login() {
      await getManager().signinRedirect();
    },
    async logout() {
      await getManager().signoutRedirect();
    },
    getAccessToken: () => session?.accessToken ?? null,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
