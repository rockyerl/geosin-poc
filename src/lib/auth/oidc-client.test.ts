import { InMemoryWebStorage, Log } from "oidc-client-ts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createOidcAuthClient } from "./oidc-client";
import { AuthConfigError } from "./types";

// Hoisted so the vi.mock factory below can reach them.
const mocks = vi.hoisted(() => ({
  signinRedirect: vi.fn(),
  signinRedirectCallback: vi.fn(),
  signoutRedirect: vi.fn(),
  getUser: vi.fn(),
  setLevel: vi.fn(),
  configs: [] as Record<string, unknown>[],
}));

vi.mock("oidc-client-ts", () => ({
  Log: { NONE: 0, setLevel: mocks.setLevel },
  InMemoryWebStorage: class InMemoryWebStorage {},
  WebStorageStateStore: class WebStorageStateStore {
    constructor(readonly options: { store: unknown }) {}
  },
  UserManager: class UserManager {
    events = { addUserLoaded: vi.fn(), addUserUnloaded: vi.fn() };
    signinRedirect = mocks.signinRedirect;
    signinRedirectCallback = mocks.signinRedirectCallback;
    signoutRedirect = mocks.signoutRedirect;
    getUser = mocks.getUser;
    constructor(config: Record<string, unknown>) {
      mocks.configs.push(config);
    }
  },
}));

const AUTHORITY = `${window.location.origin}/realms/geosint`;

function tokenWithRoles(roles: string[]): string {
  return `h.${btoa(JSON.stringify({ realm_access: { roles } }))}.s`;
}

function storedUser(overrides: Record<string, unknown> = {}) {
  return {
    expired: false,
    access_token: tokenWithRoles(["auditor"]),
    profile: { sub: "user-1", preferred_username: "analis.dummy" },
    ...overrides,
  };
}

const consoleMethods = ["log", "info", "warn", "error", "debug"] as const;

beforeEach(() => {
  for (const mock of [
    mocks.signinRedirect,
    mocks.signinRedirectCallback,
    mocks.signoutRedirect,
    mocks.getUser,
    mocks.setLevel,
  ]) {
    mock.mockReset();
  }
  mocks.configs.length = 0;
  mocks.signinRedirect.mockResolvedValue(undefined);
  mocks.signoutRedirect.mockResolvedValue(undefined);
  vi.stubEnv("VITE_OIDC_AUTHORITY", AUTHORITY);
  vi.stubEnv("VITE_OIDC_CLIENT_ID", "geosint-web");
});

afterEach(() => {
  vi.unstubAllEnvs();
  window.history.replaceState(null, "", "/");
});

describe("createOidcAuthClient", () => {
  it("TC-001 redirects to the login page once and resolves null when no user is stored", async () => {
    mocks.getUser.mockResolvedValue(null);

    const session = await createOidcAuthClient().init();

    expect(mocks.signinRedirect).toHaveBeenCalledTimes(1);
    expect(session).toBeNull();
  });

  it("redirects to the login page when the stored user has expired", async () => {
    mocks.getUser.mockResolvedValue(storedUser({ expired: true }));

    const session = await createOidcAuthClient().init();

    expect(mocks.signinRedirect).toHaveBeenCalledTimes(1);
    expect(session).toBeNull();
  });

  it("returns the session of a valid stored user without redirecting", async () => {
    mocks.getUser.mockResolvedValue(storedUser());
    const client = createOidcAuthClient();

    const session = await client.init();

    expect(mocks.signinRedirect).not.toHaveBeenCalled();
    expect(session).toEqual({
      userId: "user-1",
      displayName: "analis.dummy",
      roles: ["auditor"],
      accessToken: storedUser().access_token,
    });
    expect(client.getAccessToken()).toBe(storedUser().access_token);
  });

  it("falls back to the subject when the user has no preferred_username", async () => {
    mocks.getUser.mockResolvedValue(storedUser({ profile: { sub: "user-1" } }));

    const session = await createOidcAuthClient().init();

    expect(session?.displayName).toBe("user-1");
  });

  it("completes the sign-in on /auth/callback and replaces the URL with /cases", async () => {
    window.history.pushState(null, "", "/auth/callback?code=abc&state=xyz");
    mocks.signinRedirectCallback.mockResolvedValue(storedUser());

    const session = await createOidcAuthClient().init();

    expect(mocks.signinRedirectCallback).toHaveBeenCalledTimes(1);
    expect(mocks.getUser).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe("/cases");
    expect(window.location.search).toBe("");
    expect(session?.userId).toBe("user-1");
  });

  it("shares one redirect between two init() calls", async () => {
    mocks.getUser.mockResolvedValue(null);
    const client = createOidcAuthClient();

    const [first, second] = await Promise.all([client.init(), client.init()]);

    expect(mocks.signinRedirect).toHaveBeenCalledTimes(1);
    expect([first, second]).toEqual([null, null]);
  });

  it("shares one callback exchange between two init() calls", async () => {
    window.history.pushState(null, "", "/auth/callback?code=abc&state=xyz");
    mocks.signinRedirectCallback.mockResolvedValue(storedUser());
    const client = createOidcAuthClient();

    const [first, second] = await Promise.all([client.init(), client.init()]);

    expect(mocks.signinRedirectCallback).toHaveBeenCalledTimes(1);
    expect(second).toEqual(first);
  });

  it("throws AuthConfigError from init() for an authority on another origin", async () => {
    vi.stubEnv("VITE_OIDC_AUTHORITY", "https://idp.example.invalid/realms/geosint");
    const client = createOidcAuthClient();

    await expect(client.init()).rejects.toBeInstanceOf(AuthConfigError);
    expect(mocks.configs).toHaveLength(0);
    expect(mocks.signinRedirect).not.toHaveBeenCalled();
  });

  it.each([
    ["authority", "VITE_OIDC_AUTHORITY"],
    ["client id", "VITE_OIDC_CLIENT_ID"],
  ])("throws AuthConfigError from init() when the %s is empty", async (_name, variable) => {
    vi.stubEnv(variable, "");

    await expect(createOidcAuthClient().init()).rejects.toBeInstanceOf(AuthConfigError);
  });

  it("does not throw from the factory itself, so the provider can show the config error", () => {
    vi.stubEnv("VITE_OIDC_AUTHORITY", "");

    expect(() => createOidcAuthClient()).not.toThrow();
  });

  it("keeps tokens in memory and only the PKCE state in sessionStorage", async () => {
    mocks.getUser.mockResolvedValue(null);

    await createOidcAuthClient().init();

    const config = mocks.configs[0] as {
      userStore: { options: { store: unknown } };
      stateStore: { options: { store: unknown } };
    };
    expect(config.userStore.options.store).toBeInstanceOf(InMemoryWebStorage);
    expect(config.stateStore.options.store).toBe(window.sessionStorage);
  });

  it("uses the code flow with refresh-token renewal and no session-monitor iframe", async () => {
    mocks.getUser.mockResolvedValue(null);

    await createOidcAuthClient().init();

    expect(mocks.configs[0]).toMatchObject({
      authority: AUTHORITY,
      client_id: "geosint-web",
      redirect_uri: `${window.location.origin}/auth/callback`,
      response_type: "code",
      automaticSilentRenew: true,
      monitorSession: false,
    });
  });

  it("silences the library logger, which would otherwise print tokens and claims", () => {
    createOidcAuthClient();

    expect(mocks.setLevel).toHaveBeenCalledWith(Log.NONE);
  });

  it("writes nothing to the console during sign-in", async () => {
    const spies = consoleMethods.map((name) =>
      vi.spyOn(console, name).mockImplementation(() => {}),
    );
    mocks.getUser.mockResolvedValue(storedUser());

    await createOidcAuthClient().init();

    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });

  it("starts the sign-out redirect on logout", async () => {
    mocks.getUser.mockResolvedValue(storedUser());
    const client = createOidcAuthClient();
    await client.init();

    await client.logout();

    expect(mocks.signoutRedirect).toHaveBeenCalledTimes(1);
  });
});
