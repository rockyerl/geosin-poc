import { Code, ConnectError } from "@connectrpc/connect";
import { REQUEST_ID_HEADER } from "./interceptors";

export type ErrorMessageKey =
  | "errors.permissionDenied"
  | "errors.unauthenticated"
  | "errors.notFound"
  | "errors.invalidArgument"
  | "errors.failedPrecondition"
  | "errors.resourceExhausted"
  | "errors.unavailable"
  | "errors.deadlineExceeded"
  | "errors.unimplemented"
  | "errors.unknown";

export interface FriendlyError {
  code: Code;
  messageKey: ErrorMessageKey;
  requestId: string | null;
}

const KEYS: Partial<Record<Code, ErrorMessageKey>> = {
  [Code.PermissionDenied]: "errors.permissionDenied",
  [Code.Unauthenticated]: "errors.unauthenticated",
  [Code.NotFound]: "errors.notFound",
  [Code.InvalidArgument]: "errors.invalidArgument",
  [Code.FailedPrecondition]: "errors.failedPrecondition",
  [Code.ResourceExhausted]: "errors.resourceExhausted",
  [Code.Unavailable]: "errors.unavailable",
  [Code.DeadlineExceeded]: "errors.deadlineExceeded",
  [Code.Unimplemented]: "errors.unimplemented",
};

// Shows a code-based message plus the gateway request ID for support (TC-007); the raw server
// message is never shown, since it could echo input values.
export function toFriendlyError(error: unknown): FriendlyError {
  const err = ConnectError.from(error);
  return {
    code: err.code,
    messageKey: KEYS[err.code] ?? "errors.unknown",
    requestId: err.metadata.get(REQUEST_ID_HEADER),
  };
}
