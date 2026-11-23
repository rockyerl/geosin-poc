import { Code, ConnectError } from "@connectrpc/connect";
import { describe, expect, it } from "vitest";
import en from "@/locales/en/common.json";
import id from "@/locales/id/common.json";
import { type ErrorMessageKey, toFriendlyError } from "./errors";
import { REQUEST_ID_HEADER } from "./interceptors";

const MAPPED: [Code, ErrorMessageKey][] = [
  [Code.PermissionDenied, "errors.permissionDenied"],
  [Code.Unauthenticated, "errors.unauthenticated"],
  [Code.NotFound, "errors.notFound"],
  [Code.InvalidArgument, "errors.invalidArgument"],
  [Code.FailedPrecondition, "errors.failedPrecondition"],
  [Code.ResourceExhausted, "errors.resourceExhausted"],
  [Code.Unavailable, "errors.unavailable"],
  [Code.DeadlineExceeded, "errors.deadlineExceeded"],
  [Code.Unimplemented, "errors.unimplemented"],
];

function withRequestId(code: Code, requestId: string, message = "server text"): ConnectError {
  return new ConnectError(message, code, new Headers({ [REQUEST_ID_HEADER]: requestId }));
}

describe("toFriendlyError", () => {
  it("maps PermissionDenied with x-request-id metadata to its message key and the request ID", () => {
    const friendly = toFriendlyError(withRequestId(Code.PermissionDenied, "mock-req-000042"));

    expect(friendly).toEqual({
      code: Code.PermissionDenied,
      messageKey: "errors.permissionDenied",
      requestId: "mock-req-000042",
    });
  });

  it.each(MAPPED)("maps code %s to %s", (code, key) => {
    expect(toFriendlyError(new ConnectError("x", code)).messageKey).toBe(key);
  });

  it("maps an unmapped code to errors.unknown", () => {
    expect(toFriendlyError(new ConnectError("x", Code.Internal)).messageKey).toBe("errors.unknown");
  });

  it("maps a non-Connect error to errors.unknown with a null request ID", () => {
    const friendly = toFriendlyError(new Error("boom"));

    expect(friendly.messageKey).toBe("errors.unknown");
    expect(friendly.requestId).toBeNull();
  });

  it("returns a null request ID when the error carries none", () => {
    expect(toFriendlyError(new ConnectError("x", Code.NotFound)).requestId).toBeNull();
  });

  it("never exposes the server message, which could echo input values", () => {
    const friendly = toFriendlyError(
      withRequestId(Code.InvalidArgument, "mock-req-000001", "bad value 3201-SECRET"),
    );

    expect(JSON.stringify(friendly)).not.toContain("SECRET");
  });

  it("has a non-empty translation in id and en for every message key it can return", () => {
    const keys = new Set<string>(["errors.unknown", ...MAPPED.map(([, key]) => key)]);

    for (const key of keys) {
      const name = key.split(".")[1] as keyof typeof en.errors;
      expect(en.errors[name], `en ${key}`).toBeTruthy();
      expect(id.errors[name], `id ${key}`).toBeTruthy();
    }
  });
});
