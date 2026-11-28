import { Protocol } from "pmtiles";

export const CASE_TILE_HEADER = "X-Geosint-Case";

export interface AuthenticatedTileRequest {
  url: string;
  headers: Record<string, string>;
}

// Registers the self-hosted PMTiles protocol once for MapLibre offline basemap archives (ADR-0002).
let registeredProtocol: Protocol | null = null;
export function ensurePmtilesProtocol(): Protocol {
  if (!registeredProtocol) {
    registeredProtocol = new Protocol();
  }
  return registeredProtocol;
}

// Builds MapLibre's transformRequest hook: blocks external hosts (CLAUDE.md §3 rule 1 & 2) and
// attaches the JWT + X-Geosint-Case header to gateway/same-origin tile requests (Spec 004 FR-010).
export function createTileTransformRequest(options: {
  getAccessToken: () => string | null;
  getCaseId: () => string | null;
  appOrigin?: string;
  gatewayOrigin?: string;
}): (url: string) => AuthenticatedTileRequest {
  const baseOrigin =
    options.appOrigin ??
    (typeof window !== "undefined" ? window.location.origin : "http://localhost");
  const allowed = new Set<string>([baseOrigin]);
  if (options.gatewayOrigin) {
    allowed.add(new URL(options.gatewayOrigin, baseOrigin).origin);
  }

  return (url: string): AuthenticatedTileRequest => {
    if (url.startsWith("pmtiles://")) {
      const inner = url.slice("pmtiles://".length);
      const resolvedInner = new URL(inner, baseOrigin);
      if (!allowed.has(resolvedInner.origin)) {
        throw new Error(`Blocked external PMTiles origin: ${resolvedInner.origin}`);
      }
      return { url, headers: {} };
    }

    const resolved = new URL(url, baseOrigin);
    if (!allowed.has(resolved.origin)) {
      throw new Error(`Blocked external tile origin: ${resolved.origin}`);
    }

    const headers: Record<string, string> = {};
    const token = options.getAccessToken();
    const caseId = options.getCaseId();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (caseId) headers[CASE_TILE_HEADER] = caseId;

    return { url: resolved.toString(), headers };
  };
}

// Exercises the authenticated tile pipeline for same-origin/gateway satellite overlays.
export async function fetchAuthenticatedTile(
  url: string,
  transform: (url: string) => AuthenticatedTileRequest,
  signal?: AbortSignal,
): Promise<boolean> {
  const req = transform(url);
  const res = await fetch(req.url, { headers: req.headers, signal });
  return res.ok;
}
