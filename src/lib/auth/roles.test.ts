import { describe, expect, it } from "vitest";
import { NAV_ITEMS, visibleNavItems } from "@/app/layout/nav-items";
import { hasRole, parseRoles, ROLES } from "./roles";

function base64url(text: string): string {
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function jwt(payload: string): string {
  return `${base64url('{"alg":"none"}')}.${base64url(payload)}.signature`;
}

describe("parseRoles", () => {
  it("returns only the known roles from realm_access.roles", () => {
    const token = jwt(JSON.stringify({ realm_access: { roles: ["analyst", "bogus", "auditor"] } }));

    expect(parseRoles(token)).toEqual(["analyst", "auditor"]);
  });

  it("decodes a payload that needs the URL-safe alphabet", () => {
    // "???" encodes to "Pz8/" in base64, so the token must carry "_" after base64url conversion.
    const token = jwt('{"a":"???","realm_access":{"roles":["admin"]}}');
    expect(token).toContain("_");

    expect(parseRoles(token)).toEqual(["admin"]);
  });

  it.each([
    ["an empty string", ""],
    ["text that is not a JWT", "garbage"],
    ["a token with an undecodable payload", "a.%%%.c"],
    ["a payload that is not JSON", `a.${base64url("not json")}.c`],
    ["a payload without realm_access", jwt("{}")],
    ["a payload whose roles are not an array", jwt('{"realm_access":{"roles":"admin"}}')],
    ["a payload that is JSON null", jwt("null")],
  ])("returns no roles for %s", (_name, token) => {
    expect(parseRoles(token)).toEqual([]);
  });
});

describe("hasRole", () => {
  it("is true only for a role in the list", () => {
    expect(hasRole(["analyst"], "analyst")).toBe(true);
    expect(hasRole(["analyst"], "auditor")).toBe(false);
  });

  it("knows the four platform roles", () => {
    expect([...ROLES]).toEqual(["analyst", "supervisor", "auditor", "admin"]);
  });
});

describe("visibleNavItems", () => {
  it("hides Audit from an analyst", () => {
    const ids = visibleNavItems(["analyst"]).map((item) => item.id);

    expect(ids).not.toContain("audit");
  });

  it("shows Audit to an auditor", () => {
    const ids = visibleNavItems(["auditor"]).map((item) => item.id);

    expect(ids).toContain("audit");
  });

  it("shows every view that needs no role to an analyst", () => {
    const open = NAV_ITEMS.filter((item) => !item.requiredRole).map((item) => item.id);

    expect(visibleNavItems(["analyst"]).map((item) => item.id)).toEqual(open);
  });
});
