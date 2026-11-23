import { create, type DescMethod, type DescService } from "@bufbuild/protobuf";
import { reflect } from "@bufbuild/protobuf/reflect";
import { EmptySchema } from "@bufbuild/protobuf/wkt";
import { Code, ConnectError, createContextValues, type Interceptor } from "@connectrpc/connect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CaseService } from "@/gen/geosint/cases/v1/cases_pb";
import type { RequestContext } from "@/gen/geosint/common/v1/common_pb";
import { EntityService } from "@/gen/geosint/entity/v1/entity_pb";
import {
  type ActiveContext,
  CASE_LESS_METHODS,
  CASE_LESS_PURPOSE,
  createAuthInterceptor,
  createContextInterceptor,
  createErrorInterceptor,
} from "./interceptors";
import { GATEWAY_SERVICES } from "./services";

type Req = Parameters<ReturnType<Interceptor>>[0];
type Next = Parameters<Interceptor>[0];

const ACTIVE: ActiveContext = { caseId: "case-001", purpose: "Pemeriksaan awal (dummy)" };

function makeRequest(service: DescService, method: DescMethod, message: unknown): Req {
  const stream = method.methodKind !== "unary";
  return {
    stream,
    service,
    method,
    requestMethod: "POST",
    url: `http://gateway.invalid/${service.typeName}/${method.name}`,
    signal: new AbortController().signal,
    header: new Headers(),
    contextValues: createContextValues(),
    // Streaming calls (server, client and bidi) reach interceptors as an async iterable.
    message: stream
      ? (async function* () {
          yield message;
        })()
      : message,
  } as unknown as Req;
}

// Runs the request through the interceptor and returns every message `next` received.
async function messagesSeenByNext(
  interceptor: Interceptor,
  req: Req,
): Promise<{ messages: unknown[]; next: ReturnType<typeof vi.fn> }> {
  const messages: unknown[] = [];
  const next = vi.fn(async (r: Req) => {
    if (r.stream) {
      for await (const m of r.message as AsyncIterable<unknown>) messages.push(m);
    } else {
      messages.push(r.message);
    }
    return {} as never;
  });
  await interceptor(next as unknown as Next)(req);
  return { messages, next };
}

function ctxOf(method: DescMethod, message: unknown): RequestContext {
  const field = method.input.fields.find((f) => f.number === 1);
  if (!field) throw new Error(`${method.name} has no field 1`);
  const value = reflect(method.input, message as never).get(field);
  return (value as unknown as { message: RequestContext }).message;
}

async function rejection(promise: Promise<unknown>): Promise<ConnectError> {
  try {
    await promise;
  } catch (e) {
    return ConnectError.from(e);
  }
  throw new Error("expected the call to be rejected");
}

describe("createContextInterceptor", () => {
  const context = createContextInterceptor(() => ACTIVE);

  it("TC-003 every RPC of every gateway service carries the active case id and purpose", async () => {
    const failures: string[] = [];
    let checked = 0;

    for (const service of GATEWAY_SERVICES) {
      for (const method of service.methods) {
        checked++;
        const key = `${service.typeName}/${method.name}`;
        const request = makeRequest(service, method, create(method.input));
        try {
          const { messages } = await messagesSeenByNext(context, request);
          const ctx = ctxOf(method, messages[0]);
          const caseLess = CASE_LESS_METHODS.has(key);
          const expectedCase = caseLess ? "" : ACTIVE.caseId;
          const expectedPurpose = caseLess ? CASE_LESS_PURPOSE : ACTIVE.purpose;
          if (ctx.caseId !== expectedCase) failures.push(`${key}: caseId "${ctx.caseId}"`);
          if (ctx.purpose !== expectedPurpose) failures.push(`${key}: purpose "${ctx.purpose}"`);
          if (ctx.userId !== "") failures.push(`${key}: userId set`);
          if (ctx.roles.length !== 0) failures.push(`${key}: roles set`);
          if (ctx.requestId !== "") failures.push(`${key}: requestId set`);
        } catch (e) {
          failures.push(`${key}: ${ConnectError.from(e).message}`);
        }
      }
    }

    // Guards against a vacuous pass if the service list ever came back empty.
    expect(checked).toBeGreaterThan(GATEWAY_SERVICES.length);
    expect(failures).toEqual([]);
  });

  it("gives ListCases and CreateCase an empty case id and the case-selection purpose even with an active case", async () => {
    for (const method of [CaseService.method.listCases, CaseService.method.createCase]) {
      const request = makeRequest(CaseService, method, create(method.input));

      const { messages } = await messagesSeenByNext(context, request);

      const ctx = ctxOf(method, messages[0]);
      expect({ caseId: ctx.caseId, purpose: ctx.purpose }).toEqual({
        caseId: "",
        purpose: CASE_LESS_PURPOSE,
      });
    }
  });

  it("treats exactly the four contract case-less RPCs as case-less (WQ-009)", () => {
    expect([...CASE_LESS_METHODS].sort()).toEqual([
      "geosint.audit.v1.AuditService/GetAuditRecord",
      "geosint.audit.v1.AuditService/ListAuditRecords",
      "geosint.cases.v1.CaseService/CreateCase",
      "geosint.cases.v1.CaseService/ListCases",
    ]);
  });

  it("lets the case-less RPCs through when no case is open", async () => {
    const noCase = createContextInterceptor(() => null);
    const method = CaseService.method.listCases;

    const { next, messages } = await messagesSeenByNext(
      noCase,
      makeRequest(CaseService, method, create(method.input)),
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(ctxOf(method, messages[0]).purpose).toBe(CASE_LESS_PURPOSE);
  });

  it("rejects a data RPC with FailedPrecondition and never calls next when no case is open", async () => {
    const noCase = createContextInterceptor(() => null);
    const method = EntityService.method.getEntity;
    const next = vi.fn();

    const error = await rejection(
      noCase(next as unknown as Next)(makeRequest(EntityService, method, create(method.input))),
    );

    expect(error.code).toBe(Code.FailedPrecondition);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects a streaming data RPC with FailedPrecondition and never calls next when no case is open", async () => {
    const noCase = createContextInterceptor(() => null);
    const method = EntityService.method.searchEntities;
    const next = vi.fn();

    const error = await rejection(
      noCase(next as unknown as Next)(makeRequest(EntityService, method, create(method.input))),
    );

    expect(error.code).toBe(Code.FailedPrecondition);
    expect(next).not.toHaveBeenCalled();
  });

  it("adds the context to each message of a server-streaming request (SearchEntities)", async () => {
    const method = EntityService.method.searchEntities;
    const request = makeRequest(EntityService, method, create(method.input, { query: "bayu" }));
    expect(request.stream).toBe(true);

    const { messages } = await messagesSeenByNext(context, request);

    expect(messages).toHaveLength(1);
    const ctx = ctxOf(method, messages[0]);
    expect({ caseId: ctx.caseId, purpose: ctx.purpose }).toEqual(ACTIVE);
  });

  it("replaces a pre-filled context so a caller cannot smuggle a case, user or roles", async () => {
    const method = EntityService.method.getEntity;
    const spoofed = create(method.input, {
      ctx: {
        caseId: "case-999",
        purpose: "spoofed",
        userId: "someone-else",
        roles: ["admin"],
        requestId: "forged-id",
      },
    });

    const { messages } = await messagesSeenByNext(
      context,
      makeRequest(EntityService, method, spoofed),
    );

    const ctx = ctxOf(method, messages[0]);
    expect({
      caseId: ctx.caseId,
      purpose: ctx.purpose,
      userId: ctx.userId,
      roles: ctx.roles,
      requestId: ctx.requestId,
    }).toEqual({ ...ACTIVE, userId: "", roles: [], requestId: "" });
  });

  it("throws Internal for a method whose first field is not a RequestContext", async () => {
    const method = { ...EntityService.method.getEntity, input: EmptySchema } as DescMethod;
    const next = vi.fn();

    const error = await rejection(
      context(next as unknown as Next)(makeRequest(EntityService, method, create(EmptySchema))),
    );

    expect(error.code).toBe(Code.Internal);
    expect(next).not.toHaveBeenCalled();
  });
});

describe("createAuthInterceptor", () => {
  const method = EntityService.method.getEntity;

  it("sets Authorization: Bearer <token> when a token exists", async () => {
    const request = makeRequest(EntityService, method, create(method.input));

    await messagesSeenByNext(
      createAuthInterceptor(() => "tok-123"),
      request,
    );

    expect(request.header.get("Authorization")).toBe("Bearer tok-123");
  });

  it("sets no Authorization header when the token is null, and still calls next", async () => {
    const request = makeRequest(EntityService, method, create(method.input));

    const { next } = await messagesSeenByNext(
      createAuthInterceptor(() => null),
      request,
    );

    expect(request.header.has("Authorization")).toBe(false);
    expect(next).toHaveBeenCalledTimes(1);
  });
});

describe("createErrorInterceptor", () => {
  const method = EntityService.method.getEntity;
  const request = () => makeRequest(EntityService, method, create(method.input));
  const consoleMethods = ["log", "info", "warn", "error", "debug"] as const;
  let spies: ReturnType<typeof vi.spyOn>[];

  beforeEach(() => {
    spies = consoleMethods.map((name) => vi.spyOn(console, name).mockImplementation(() => {}));
  });

  afterEach(() => {
    for (const spy of spies) spy.mockRestore();
  });

  it("calls onUnauthenticated once on Unauthenticated and rethrows the ConnectError", async () => {
    const onUnauthenticated = vi.fn();
    const original = new ConnectError("expired", Code.Unauthenticated);
    const next = vi.fn(async () => {
      throw original;
    });

    const error = await rejection(
      createErrorInterceptor(onUnauthenticated)(next as unknown as Next)(request()),
    );

    expect(onUnauthenticated).toHaveBeenCalledTimes(1);
    expect(error).toBe(original);
  });

  it("does not call onUnauthenticated for other codes", async () => {
    const onUnauthenticated = vi.fn();
    const next = vi.fn(async () => {
      throw new ConnectError("no", Code.PermissionDenied);
    });

    const error = await rejection(
      createErrorInterceptor(onUnauthenticated)(next as unknown as Next)(request()),
    );

    expect(error.code).toBe(Code.PermissionDenied);
    expect(onUnauthenticated).not.toHaveBeenCalled();
  });

  it("wraps a non-Connect failure in a ConnectError", async () => {
    const next = vi.fn(async () => {
      throw new TypeError("network down");
    });

    const error = await rejection(
      createErrorInterceptor(vi.fn())(next as unknown as Next)(request()),
    );

    expect(error).toBeInstanceOf(ConnectError);
  });

  it("writes nothing to the console, even for a failure that carries a token", async () => {
    const next = vi.fn(async () => {
      throw new ConnectError("Bearer secret-token-value", Code.Unauthenticated);
    });

    await rejection(createErrorInterceptor(vi.fn())(next as unknown as Next)(request()));

    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
  });
});
