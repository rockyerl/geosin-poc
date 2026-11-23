import { create, type Message } from "@bufbuild/protobuf";
import { reflect } from "@bufbuild/protobuf/reflect";
import { Code, ConnectError, type Interceptor } from "@connectrpc/connect";
import { RequestContextSchema } from "@/gen/geosint/common/v1/common_pb";

// ASSUMPTION (WQ-008): the gateway returns the request ID in this response header or trailer.
export const REQUEST_ID_HEADER = "x-request-id";

// The case-less RPCs, as the built contracts define them (cases.proto, audit.proto; WQ-009).
// Audit review spans cases, so AuditService carries no case.
export const CASE_LESS_METHODS: ReadonlySet<string> = new Set([
  "geosint.cases.v1.CaseService/ListCases",
  "geosint.cases.v1.CaseService/CreateCase",
  "geosint.audit.v1.AuditService/ListAuditRecords",
  "geosint.audit.v1.AuditService/GetAuditRecord",
]);

// ASSUMPTION (WQ-009): purpose sent on the case-less RPCs.
export const CASE_LESS_PURPOSE = "case selection";

export interface ActiveContext {
  caseId: string;
  purpose: string;
}

export function createAuthInterceptor(getAccessToken: () => string | null): Interceptor {
  return (next) => async (req) => {
    const token = getAccessToken();
    if (token) req.header.set("Authorization", `Bearer ${token}`);
    return next(req);
  };
}

// No case, no queries (CLAUDE.md rule 3, contracts ADR-0003): fails closed before any request leaves.
// The gateway overwrites user_id, roles and request_id, so the client never sets them.
export function createContextInterceptor(getContext: () => ActiveContext | null): Interceptor {
  return (next) => async (req) => {
    const key = `${req.service.typeName}/${req.method.name}`;
    const caseLess = CASE_LESS_METHODS.has(key);

    const field = req.method.input.fields.find((f) => f.number === 1);
    if (
      field?.fieldKind !== "message" ||
      field.message.typeName !== "geosint.common.v1.RequestContext"
    ) {
      throw new ConnectError(`${key} has no RequestContext at field 1`, Code.Internal);
    }

    const active = getContext();
    if (!caseLess && !active) throw new ConnectError("No active case", Code.FailedPrecondition);

    const ctx = create(
      RequestContextSchema,
      caseLess || !active
        ? { caseId: "", purpose: CASE_LESS_PURPOSE }
        : { caseId: active.caseId, purpose: active.purpose },
    );
    const input = req.method.input;
    // A message-typed field needs a ReflectMessage value, not the plain message (protobuf-es v2).
    const setCtx = (message: Message) =>
      reflect(input, message).set(field, reflect(RequestContextSchema, ctx));

    if (req.stream) {
      const source = req.message;
      const withCtx = (async function* () {
        for await (const message of source) {
          setCtx(message);
          yield message;
        }
      })();
      return next({ ...req, message: withCtx });
    }

    setCtx(req.message);
    return next(req);
  };
}

export function createErrorInterceptor(onUnauthenticated: () => void): Interceptor {
  return (next) => async (req) => {
    try {
      return await next(req);
    } catch (e) {
      const err = ConnectError.from(e);
      if (err.code === Code.Unauthenticated) onUnauthenticated();
      throw err;
    }
  };
}
