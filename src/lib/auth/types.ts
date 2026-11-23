import type { Role } from "./roles";

export class AuthConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthConfigError";
  }
}

export interface AuthSession {
  userId: string;
  displayName: string;
  roles: readonly Role[];
  accessToken: string;
}

export interface AuthClient {
  /** Resolves the session, or null when a login redirect has started. Handles /auth/callback. */
  init(): Promise<AuthSession | null>;
  login(): Promise<void>;
  logout(): Promise<void>;
  getAccessToken(): string | null;
  subscribe(listener: (session: AuthSession | null) => void): () => void;
}
