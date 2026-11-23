export const ROLES = ["analyst", "supervisor", "auditor", "admin"] as const;
export type Role = (typeof ROLES)[number];

function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

// ASSUMPTION (WQ-010): realm roles sit in the access token at realm_access.roles.
// The UI uses roles only to hide navigation; the gateway enforces access.
export function parseRoles(accessToken: string): Role[] {
  try {
    const payload = accessToken.split(".")[1];
    if (!payload) return [];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const roles: unknown = JSON.parse(json)?.realm_access?.roles;
    return Array.isArray(roles) ? roles.filter(isRole) : [];
  } catch {
    return [];
  }
}

export function hasRole(roles: readonly Role[], role: Role): boolean {
  return roles.includes(role);
}
