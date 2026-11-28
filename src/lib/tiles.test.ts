import { describe, expect, it } from "vitest";
import { CASE_TILE_HEADER, createTileTransformRequest, ensurePmtilesProtocol } from "./tiles";

describe("tiles", () => {
  it("attaches Authorization and X-Geosint-Case headers to same-origin and gateway tile URLs", () => {
    const transform = createTileTransformRequest({
      getAccessToken: () => "jwt-token-123",
      getCaseId: () => "case-001",
      appOrigin: "http://127.0.0.1:5173",
      gatewayOrigin: "https://gw.internal:8443",
    });

    expect(transform("/assets/satellite/after-true-color.svg")).toEqual({
      url: "http://127.0.0.1:5173/assets/satellite/after-true-color.svg",
      headers: {
        Authorization: "Bearer jwt-token-123",
        [CASE_TILE_HEADER]: "case-001",
      },
    });

    expect(transform("https://gw.internal:8443/tiles/sat/10/818/529.png").headers).toEqual({
      Authorization: "Bearer jwt-token-123",
      [CASE_TILE_HEADER]: "case-001",
    });
  });

  it("blocks external tile and PMTiles origins (CLAUDE.md rule 1 & 2)", () => {
    const transform = createTileTransformRequest({
      getAccessToken: () => "jwt-token-123",
      getCaseId: () => "case-001",
      appOrigin: "http://127.0.0.1:5173",
    });

    expect(() => transform("https://api.mapbox.com/v4/tiles.png")).toThrow(/Blocked external/);
    expect(() => transform("pmtiles://https://cdn.example.com/indonesia.pmtiles")).toThrow(
      /Blocked external/,
    );
    expect(transform("pmtiles:///assets/map/indonesia.pmtiles").url).toBe(
      "pmtiles:///assets/map/indonesia.pmtiles",
    );
  });

  it("registers a singleton PMTiles protocol instance", () => {
    expect(ensurePmtilesProtocol()).toBe(ensurePmtilesProtocol());
  });
});
