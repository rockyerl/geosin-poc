import { OSM_TILE_ORIGIN } from "./map-providers";

// Single source of the security headers (FR-008, CLAUDE.md rule 1): dev server, preview server
// and the nginx draft for geosint-deploy all derive from here, so the CSP cannot drift.

// biome-ignore lint/suspicious/noTemplateCurlyInString: envsubst placeholder for geosint-deploy
export const GATEWAY_ORIGIN_PLACEHOLDER = "${GEOSINT_GATEWAY_ORIGIN}";

export interface SecurityHeaderOptions {
  gatewayOrigin?: string | undefined;
  devNonce?: string | undefined;
}

export function normalizeGatewayOrigin(url: string): string {
  const parsed = new URL(url);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("VITE_GATEWAY_URL must be an http(s) URL");
  }
  return parsed.origin;
}

// Never 'unsafe-inline' / 'unsafe-eval'. frame-ancestors is 'self' (not 'none') because
// oidc-client-ts silent renew (001/02) frames the app's own callback page.
function composeCsp(connectExtra: string | undefined, nonce: string | undefined): string {
  const nonceSource = nonce ? ` 'nonce-${nonce}'` : "";
  const connectSource = connectExtra ? ` ${connectExtra}` : "";
  return [
    "default-src 'self'",
    `script-src 'self'${nonceSource}`,
    `style-src 'self'${nonceSource}`,
    `img-src 'self' ${OSM_TILE_ORIGIN}`,
    "font-src 'self'",
    `connect-src 'self'${connectSource} ${OSM_TILE_ORIGIN}`,
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join("; ");
}

export function buildCsp(options: SecurityHeaderOptions = {}): string {
  const gateway = options.gatewayOrigin ? normalizeGatewayOrigin(options.gatewayOrigin) : undefined;
  return composeCsp(gateway, options.devNonce);
}

function headersFromCsp(csp: string): Record<string, string> {
  return {
    "Content-Security-Policy": csp,
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  };
}

export function securityHeaders(options: SecurityHeaderOptions = {}): Record<string, string> {
  return headersFromCsp(buildCsp(options));
}

export function renderNginxSecurityHeaders(): string {
  const headers = headersFromCsp(composeCsp(GATEWAY_ORIGIN_PLACEHOLDER, undefined));
  const lines = [
    "# Draft for geosint-deploy. Generated from config/security-headers.ts;",
    "# a unit test keeps the two identical. Do not edit by hand.",
    `# envsubst replaces ${GATEWAY_ORIGIN_PLACEHOLDER} at container start.`,
    ...Object.entries(headers).map(([name, value]) => `add_header ${name} "${value}" always;`),
  ];
  return `${lines.join("\n")}\n`;
}
