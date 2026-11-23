import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { type AuthClient, AuthConfigError, type AuthSession } from "./types";

interface AuthValue {
  session: AuthSession;
  logout(): Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

type State =
  | { status: "pending" }
  | { status: "ready"; session: AuthSession }
  | { status: "config-error" }
  | { status: "error" };

export function AuthProvider({ client, children }: { client: AuthClient; children: ReactNode }) {
  const { t } = useTranslation();
  const [state, setState] = useState<State>({ status: "pending" });

  useEffect(() => {
    let cancelled = false;
    client
      .init()
      .then((session) => {
        // null means a login redirect has started; keep the status screen.
        if (!cancelled && session) setState({ status: "ready", session });
      })
      .catch((e: unknown) => {
        // The error itself is never logged or shown: it can carry token or URL data.
        if (cancelled) return;
        setState({ status: e instanceof AuthConfigError ? "config-error" : "error" });
      });
    const unsubscribe = client.subscribe((session) => {
      if (session) setState({ status: "ready", session });
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [client]);

  const session = state.status === "ready" ? state.session : null;
  const value = useMemo<AuthValue | null>(
    () => (session ? { session, logout: () => client.logout() } : null),
    [session, client],
  );

  if (state.status === "config-error" || state.status === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-gutter">
        <p
          role="alert"
          className="max-w-xl rounded-md border border-destructive bg-card p-3 text-sm text-foreground"
        >
          {state.status === "config-error" ? t("auth.configError") : t("auth.signInFailed")}
        </p>
      </div>
    );
  }

  if (!value) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        <p role="status">{t("auth.redirecting")}</p>
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
