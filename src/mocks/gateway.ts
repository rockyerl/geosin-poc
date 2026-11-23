import { Code, ConnectError } from "@connectrpc/connect";
import type { RequestContext } from "@/gen/geosint/common/v1/common_pb";
import { hasRole, type Role } from "@/lib/auth/roles";
import type { AuthSession } from "@/lib/auth/types";
import { REQUEST_ID_HEADER } from "@/lib/interceptors";
import type { FixtureDb } from "./fixtures/build";

export interface CheckOptions {
  caseLess?: boolean;
  role?: Role;
}

export interface MockGateway {
  nextRequestId(): string;
  /** The signed-in mock user, as the gateway would read it from the token. */
  session(): AuthSession | null;
  error(code: Code, message: string): ConnectError;
  check(ctx: RequestContext | undefined, opts: CheckOptions, db: FixtureDb): void;
}

// Emulates the checks the real gateway makes, so the UI meets the same errors in mock mode.
export function createMockGateway(getSession: () => AuthSession | null): MockGateway {
  let counter = 0;
  const nextRequestId = () => `mock-req-${String(++counter).padStart(6, "0")}`;
  const error = (code: Code, message: string) =>
    new ConnectError(message, code, new Headers({ [REQUEST_ID_HEADER]: nextRequestId() }));

  return {
    nextRequestId,
    session: getSession,
    error,
    check(ctx, opts, db) {
      if (!ctx?.purpose) throw error(Code.InvalidArgument, "purpose is required");
      const session = getSession();
      if (!opts.caseLess) {
        if (!ctx.caseId) throw error(Code.InvalidArgument, "case_id is required");
        const found = db.cases.find((c) => c.id === ctx.caseId);
        if (!found) throw error(Code.NotFound, "case not found");
        // ASSUMPTION (CQ-001): members and supervisors may open a case.
        const isMember = found.members.some((m) => m.userId === session?.userId);
        const isSupervisor = !!session && hasRole(session.roles, "supervisor");
        if (!isMember && !isSupervisor) throw error(Code.PermissionDenied, "not a case member");
      }
      if (opts.role && !(session && hasRole(session.roles, opts.role))) {
        throw error(Code.PermissionDenied, "role required");
      }
    },
  };
}
