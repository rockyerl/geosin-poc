import type { DescService } from "@bufbuild/protobuf";
import { createClient, type Transport } from "@connectrpc/connect";
import type { Role } from "@/lib/auth/roles";
import type { AuthSession } from "@/lib/auth/types";
import {
  type ActiveContext,
  createAuthInterceptor,
  createContextInterceptor,
  createErrorInterceptor,
} from "@/lib/interceptors";
import { createMockTransport } from "@/mocks/router-transport";

export const DEFAULT_PURPOSE = "Pemeriksaan awal (dummy)";

export interface TestApiOptions {
  roles?: readonly Role[];
  /** The active case context; null means no case is open. */
  active?: ActiveContext | null;
  /** Reads the context from elsewhere (e.g. the case store); wins over `active`. */
  getContext?: () => ActiveContext | null;
  userId?: string;
  onUnauthenticated?: () => void;
}

// A fresh mock transport per call: it holds the request-ID counter, the case counter and the
// mutable fixture db, so tests must not share one. The real interceptors run, as in the app.
export function createTestApi(options: TestApiOptions = {}) {
  const session: AuthSession = {
    userId: options.userId ?? "mock-user",
    displayName: "analis.dummy",
    roles: options.roles ?? ["analyst"],
    accessToken: "test-token",
  };
  let active: ActiveContext | null =
    options.active === undefined
      ? { caseId: "case-001", purpose: DEFAULT_PURPOSE }
      : options.active;

  const transport: Transport = createMockTransport(
    [
      createErrorInterceptor(options.onUnauthenticated ?? (() => {})),
      createAuthInterceptor(() => session.accessToken),
      createContextInterceptor(options.getContext ?? (() => active)),
    ],
    () => session,
  );

  return {
    session,
    transport,
    setActive(next: ActiveContext | null) {
      active = next;
    },
    client<S extends DescService>(service: S) {
      return createClient(service, transport);
    },
  };
}
