import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildCsp,
  GATEWAY_ORIGIN_PLACEHOLDER,
  renderNginxSecurityHeaders,
  securityHeaders,
} from "./security-headers";

function directives(csp: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const part of csp.split("; ")) {
    const [name, ...values] = part.split(" ");
    if (name) result[name] = values.join(" ");
  }
  return result;
}

describe("buildCsp", () => {
  it("allows only the app, gateway, and approved OSM basemap origins", () => {
    const csp = directives(buildCsp());

    expect(csp["default-src"]).toBe("'self'");
    expect(csp["connect-src"]).toBe("'self' https://tile.openstreetmap.org");
    expect(csp["img-src"]).toBe("'self' https://tile.openstreetmap.org");
  });

  it("never allows unsafe-inline or unsafe-eval", () => {
    const csp = buildCsp({ gatewayOrigin: "https://gw.example:8443", devNonce: "abc" });

    expect(csp).not.toContain("unsafe-inline");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("reduces the gateway URL to its origin in connect-src", () => {
    const csp = directives(buildCsp({ gatewayOrigin: "https://gw.example:8443/api/" }));

    expect(csp["connect-src"]).toBe(
      "'self' https://gw.example:8443 https://tile.openstreetmap.org",
    );
  });

  it("rejects a gateway URL that is not http or https", () => {
    expect(() => buildCsp({ gatewayOrigin: "ftp://x" })).toThrow();
  });

  it("rejects a gateway value that is not a URL", () => {
    expect(() => buildCsp({ gatewayOrigin: "not a url" })).toThrow();
  });

  it("adds the dev nonce to script-src and style-src only", () => {
    const csp = directives(buildCsp({ devNonce: "abc123" }));

    expect(csp["script-src"]).toContain("'nonce-abc123'");
    expect(csp["style-src"]).toContain("'nonce-abc123'");
    const others = Object.entries(csp).filter(
      ([name]) => name !== "script-src" && name !== "style-src",
    );
    for (const [, value] of others) expect(value).not.toContain("nonce");
  });

  it("omits any nonce when no dev nonce is given", () => {
    expect(buildCsp()).not.toContain("nonce");
  });

  it("allows framing by the app itself for silent renew", () => {
    expect(directives(buildCsp())["frame-ancestors"]).toBe("'self'");
  });

  it("is deterministic for the same options", () => {
    const options = { gatewayOrigin: "https://gw.example:8443", devNonce: "n" };

    expect(buildCsp(options)).toBe(buildCsp(options));
  });
});

describe("securityHeaders", () => {
  it("sends only the app origin as a cross-origin referrer", () => {
    expect(securityHeaders()["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
  });

  it("includes the CSP built from the same options", () => {
    const options = { gatewayOrigin: "https://gw.example:8443" };

    expect(securityHeaders(options)["Content-Security-Policy"]).toBe(buildCsp(options));
  });
});

describe("nginx draft", () => {
  it("keeps the committed template identical to the generated headers", () => {
    // Resolved from the project root (Vitest's cwd): under jsdom, import.meta.url is not a file: URL.
    const path = resolve(process.cwd(), "deploy/nginx/security-headers.conf.template");
    const committed = readFileSync(path, "utf8").replaceAll("\r\n", "\n");

    expect(committed).toBe(renderNginxSecurityHeaders());
  });

  it("leaves the gateway origin as an envsubst placeholder", () => {
    expect(renderNginxSecurityHeaders()).toContain(
      `connect-src 'self' ${GATEWAY_ORIGIN_PLACEHOLDER}`,
    );
  });
});
